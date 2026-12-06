create function add_options_on_approval()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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
$$;

create trigger impacts_add_options
  after update of approved on impacts
  for each row execute function add_options_on_approval();
