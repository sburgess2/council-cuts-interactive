create schema private;

create table private.config (
  salt text not null default gen_random_uuid()::text
);

insert into private.config default values;

create table cuts (
  name text primary key,
  status text not null,
  loss text not null,
  position int not null
);

create table impacts (
  id bigint generated always as identity primary key,
  label text not null check (char_length(label) between 1 and 60),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index impacts_label_unique on impacts (lower(label));

create table submissions (
  id bigint generated always as identity primary key,
  area text not null check (area in ('Palmerston North', 'Manawatū District', 'Somewhere else')),
  network_hash text,
  created_at timestamptz not null default now()
);

create index submissions_network_hash on submissions (network_hash);

create table responses (
  id bigint generated always as identity primary key,
  submission_id bigint references submissions (id) on delete cascade,
  cut text not null references cuts (name) on update cascade,
  impact_id bigint not null references impacts (id) on delete cascade,
  source text not null default 'public' check (source in ('public', 'author')),
  created_at timestamptz not null default now()
);

create index responses_impact_id on responses (impact_id);

create table cut_options (
  cut text not null references cuts (name) on update cascade on delete cascade,
  impact_id bigint not null references impacts (id) on delete cascade,
  primary key (cut, impact_id)
);
create index responses_submission_id on responses (submission_id);

alter table cuts enable row level security;
alter table impacts enable row level security;
alter table submissions enable row level security;
alter table responses enable row level security;
alter table cut_options enable row level security;

revoke all on cuts, impacts, submissions, responses, cut_options from anon, authenticated;
grant select on cuts, impacts, cut_options to anon, authenticated;

create policy "Visitors can read the cuts"
  on cuts for select to anon, authenticated
  using (true);

create policy "Visitors can read the options for each cut"
  on cut_options for select to anon, authenticated
  using (true);

create policy "Visitors can read approved impacts"
  on impacts for select to anon, authenticated
  using (approved);

create function get_link_counts()
returns table (cut text, impact text, n int)
language sql
stable
security definer
set search_path = public
as $$
  select r.cut, i.label, count(*)::int
  from responses r
  join impacts i on i.id = r.impact_id
  left join submissions s on s.id = r.submission_id
  where i.approved
    and (r.submission_id is null or s.area <> 'Somewhere else')
  group by r.cut, i.label;
$$;

create function get_respondent_count()
returns int
language sql
stable
security definer
set search_path = public
as $
  select count(*)::int from submissions where area <> 'Somewhere else';
$;

create function submit_answers(p_area text, p_answers jsonb)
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
  where network_hash is not null and created_at < now() - interval '1 day';

  ip := split_part(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1);
  if nullif(btrim(ip), '') is not null then
    hash := encode(sha256(convert_to(btrim(ip) || (select salt from private.config), 'UTF8')), 'hex');
    if exists (select 1 from submissions where network_hash = hash) then
      raise exception 'Already submitted from this connection today';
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
    end loop;

    if not exists (select 1 from responses where submission_id = sub_id and cut = cut_name) then
      raise exception 'Each answered cut needs at least one impact';
    end if;
  end loop;
end;
$$;

create function add_options_on_approval()
returns trigger
language plpgsql
security definer
set search_path = public
as $
begin
  if new.approved and not coalesce(old.approved, false) then
    insert into cut_options (cut, impact_id)
    select distinct r.cut, new.id
    from responses r
    where r.impact_id = new.id
    on conflict do nothing;
  end if;
  return new;
end;
$;

create trigger impacts_add_options
  after update of approved on impacts
  for each row execute function add_options_on_approval();

revoke execute on function get_link_counts() from public;
revoke execute on function get_respondent_count() from public;
revoke execute on function submit_answers(text, jsonb) from public;
grant execute on function get_link_counts() to anon, authenticated;
grant execute on function get_respondent_count() to anon, authenticated;
grant execute on function submit_answers(text, jsonb) to anon, authenticated;
