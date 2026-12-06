create function get_impact_people()
returns table (impact text, n int)
language sql
stable
security definer
set search_path = public
as $$
  select i.label,
         (
           count(distinct r.submission_id) filter (where s.area <> 'Somewhere else')
           + case when bool_or(r.submission_id is null) then 1 else 0 end
         )::int
  from responses r
  join impacts i on i.id = r.impact_id
  left join submissions s on s.id = r.submission_id
  where i.approved
  group by i.label;
$$;

revoke execute on function get_impact_people() from public;
grant execute on function get_impact_people() to anon, authenticated;
