alter table impacts add column offered boolean not null default false;

update impacts set offered = true where id in (select impact_id from cut_options);

alter table impacts
  add constraint offered_needs_approval check (not offered or approved);

drop trigger if exists impacts_add_options on impacts;
drop function if exists add_options_on_approval();

create or replace function add_options_on_offer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.offered and not coalesce(old.offered, false) then
    insert into cut_options (cut, impact_id)
    select distinct r.cut, new.id
    from responses r
    where r.impact_id = new.id
    on conflict do nothing;
  elsif not new.offered and coalesce(old.offered, false) then
    delete from cut_options where impact_id = new.id;
  end if;
  return new;
end;
$$;

create trigger impacts_add_options
  after update of offered on impacts
  for each row execute function add_options_on_offer();

create or replace function submit_answers(p_area text, p_answers jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  answer jsonb;
  cut_name text;
  ids bigint[];
  other text;
  other_id bigint;
  sub_id bigint;
  ip text;
  hash text;
begin
  update submissions set network_hash = null
  where network_hash is not null and created_at < now() - interval '2 hours';

  ip := split_part(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1);
  if nullif(btrim(ip), '') is not null then
    hash := encode(sha256(convert_to(btrim(ip) || (select salt from private.config), 'UTF8')), 'hex');
    if exists (select 1 from submissions where network_hash = hash) then
      raise exception 'Already submitted from this connection recently';
    end if;
  end if;

  if jsonb_typeof(p_answers) is distinct from 'array' or jsonb_array_length(p_answers) = 0 then
    raise exception 'Nothing to submit';
  end if;

  if (select count(distinct a.value ->> 'cut') from jsonb_array_elements(p_answers) as a(value))
     <> jsonb_array_length(p_answers) then
    raise exception 'Each cut can only be answered once';
  end if;

  insert into submissions (area, network_hash) values (p_area, hash) returning id into sub_id;

  for answer in select * from jsonb_array_elements(p_answers) loop
    cut_name := answer ->> 'cut';

    if not exists (select 1 from cuts where name = cut_name) then
      raise exception 'Unknown cut';
    end if;

    select coalesce(array_agg(distinct value::bigint), '{}')
    into ids
    from jsonb_array_elements_text(coalesce(answer -> 'impacts', '[]'));

    if exists (
      select 1 from unnest(ids) as t(id)
      where not exists (select 1 from impacts i where i.id = t.id and i.approved)
    ) then
      raise exception 'Unknown impact';
    end if;

    if jsonb_array_length(coalesce(answer -> 'others', '[]')) > 3 then
      raise exception 'No more than 3 suggested impacts per cut';
    end if;

    insert into responses (submission_id, cut, impact_id)
    select sub_id, cut_name, unnest(ids);

    for other in
      select nullif(btrim(value), '')
      from jsonb_array_elements_text(coalesce(answer -> 'others', '[]'))
    loop
      continue when other is null;

      if char_length(other) > 60 then
        raise exception 'Suggested impacts must be 60 characters or fewer';
      end if;

      select id into other_id from impacts where lower(label) = lower(other);
      if other_id is null then
        insert into impacts (label) values (other) returning id into other_id;
      end if;

      if not exists (
        select 1 from responses
        where submission_id = sub_id and cut = cut_name and impact_id = other_id
      ) then
        insert into responses (submission_id, cut, impact_id) values (sub_id, cut_name, other_id);
      end if;

      if exists (select 1 from impacts where id = other_id and offered) then
        insert into cut_options (cut, impact_id) values (cut_name, other_id)
        on conflict do nothing;
      end if;
    end loop;

    if not exists (select 1 from responses where submission_id = sub_id and cut = cut_name) then
      raise exception 'Each answered cut needs at least one impact';
    end if;
  end loop;
end;
$$;

create or replace function merge_impacts(p_keep text, p_merge text)
returns text
language plpgsql
set search_path = public
as $$
declare
  keep_id bigint;
  keep_offered boolean;
  merge_id bigint;
  moved int;
begin
  select id, offered into keep_id, keep_offered from impacts where lower(label) = lower(p_keep);
  select id into merge_id from impacts where lower(label) = lower(p_merge);

  if keep_id is null then
    raise exception 'No impact called "%"', p_keep;
  end if;
  if merge_id is null then
    raise exception 'No impact called "%"', p_merge;
  end if;
  if keep_id = merge_id then
    raise exception 'Those are the same impact';
  end if;

  delete from responses m
  using responses k
  where m.impact_id = merge_id
    and k.impact_id = keep_id
    and m.cut = k.cut
    and m.source = k.source
    and m.submission_id is not distinct from k.submission_id;

  update responses set impact_id = keep_id where impact_id = merge_id;
  get diagnostics moved = row_count;

  if keep_offered then
    insert into cut_options (cut, impact_id)
    select cut, keep_id from cut_options where impact_id = merge_id
    on conflict do nothing;

    insert into cut_options (cut, impact_id)
    select distinct cut, keep_id from responses where impact_id = keep_id
    on conflict do nothing;
  end if;

  delete from impacts where id = merge_id;

  return format('Moved %s responses from "%s" into "%s"', moved, p_merge, p_keep);
end;
$$;
