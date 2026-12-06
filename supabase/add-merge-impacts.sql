create function merge_impacts(p_keep text, p_merge text)
returns text
language plpgsql
set search_path = public
as $$
declare
  keep_id bigint;
  keep_approved boolean;
  merge_id bigint;
  moved int;
begin
  select id, approved into keep_id, keep_approved from impacts where lower(label) = lower(p_keep);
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

  insert into cut_options (cut, impact_id)
  select cut, keep_id from cut_options where impact_id = merge_id
  on conflict do nothing;

  if keep_approved then
    insert into cut_options (cut, impact_id)
    select distinct cut, keep_id from responses where impact_id = keep_id
    on conflict do nothing;
  end if;

  delete from impacts where id = merge_id;

  return format('Moved %s responses from "%s" into "%s"', moved, p_merge, p_keep);
end;
$$;

revoke execute on function merge_impacts(text, text) from public, anon, authenticated;
