do $$
declare
  n int;
  before_n int;
  any_impact bigint;
  report text := '';
begin
  set local role anon;

  begin
    perform 1 from responses limit 1;
    report := report || 'read responses: ALLOWED (should be refused)' || E'\n';
  exception when others then
    report := report || 'read responses: refused (expected)' || E'\n';
  end;

  begin
    perform 1 from submissions limit 1;
    report := report || 'read submissions: ALLOWED (should be refused)' || E'\n';
  exception when others then
    report := report || 'read submissions: refused (expected)' || E'\n';
  end;

  begin
    update impacts set approved = true;
    report := report || 'update impacts: ALLOWED (should be refused)' || E'\n';
  exception when others then
    report := report || 'update impacts: refused (expected)' || E'\n';
  end;

  begin
    delete from responses;
    report := report || 'delete responses: ALLOWED (should be refused)' || E'\n';
  exception when others then
    report := report || 'delete responses: refused (expected)' || E'\n';
  end;

  begin
    insert into impacts (label, approved) values ('Test impact', true);
    report := report || 'insert impacts: ALLOWED (should be refused)' || E'\n';
  exception when others then
    report := report || 'insert impacts: refused (expected)' || E'\n';
  end;

  begin
    perform submit_answers('Palmerston North', '[{"cut": "Not a real cut", "others": ["Test"]}]');
    report := report || 'submit unknown cut: ALLOWED (should be refused)' || E'\n';
  exception when others then
    report := report || 'submit unknown cut: refused (expected)' || E'\n';
  end;

  begin
    perform submit_answers('Palmerston North', '[{"cut": "Youth Space", "others": ["A"]}, {"cut": "Youth Space", "others": ["B"]}]');
    report := report || 'submit same cut twice: ALLOWED (should be refused)' || E'\n';
  exception when others then
    report := report || 'submit same cut twice: refused (expected)' || E'\n';
  end;

  select id into any_impact from impacts limit 1;
  perform submit_answers('Palmerston North', jsonb_build_array(
    jsonb_build_object('cut', 'Youth Space', 'impacts', jsonb_build_array(any_impact), 'others', jsonb_build_array('A test suggestion', 'Another test')),
    jsonb_build_object('cut', 'Awapuni Library', 'impacts', jsonb_build_array(any_impact))
  ));
  report := report || 'submit two cuts with two suggestions: accepted (expected)' || E'\n';

  begin
    perform submit_answers('Nowhere', '[{"cut": "Youth Space", "others": ["Test"]}]');
    report := report || 'submit unknown area: ALLOWED (should be refused)' || E'\n';
  exception when others then
    report := report || 'submit unknown area: refused (expected)' || E'\n';
  end;

  select coalesce(sum(c.n), 0) into before_n from get_link_counts() c where c.cut = 'Roslyn Library';
  perform submit_answers('Somewhere else', jsonb_build_array(
    jsonb_build_object('cut', 'Roslyn Library', 'impacts', jsonb_build_array(any_impact))
  ));
  select coalesce(sum(c.n), 0) into n from get_link_counts() c where c.cut = 'Roslyn Library';
  report := report || format('out-of-area answer changes the counts: %s (expect false)', n <> before_n) || E'\n';

  begin
    perform 1 from private.config;
    report := report || 'read private settings: ALLOWED (should be refused)' || E'\n';
  exception when others then
    report := report || 'read private settings: refused (expected)' || E'\n';
  end;

  select count(*) into n from impacts where not approved;
  report := report || format('pending impacts visible to visitors: %s (expect 0)', n) || E'\n';

  select count(*) into n from get_link_counts() where impact = 'A test suggestion';
  report := report || format('pending impact in counts: %s (expect 0)', n) || E'\n';

  select count(*) into n from get_link_counts();
  report := report || format('rows in get_link_counts: %s (expect about 84)', n);

  raise exception E'Test report (this error rolls back every change):\n%', report;
end;
$$;
