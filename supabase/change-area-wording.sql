do $$
declare
  c text;
begin
  select conname into c
  from pg_constraint
  where conrelid = 'submissions'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%area%';
  if c is not null then
    execute format('alter table submissions drop constraint %I', c);
  end if;
end;
$$;

update submissions
set area = 'Manawatū region, outside Palmerston North'
where area = 'Manawatū District';

alter table submissions
  add constraint submissions_area_check
  check (area in ('Palmerston North', 'Manawatū region, outside Palmerston North', 'Somewhere else'));
