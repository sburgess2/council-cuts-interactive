# Moderating the council cuts chart

How to manage suggested impacts, the choices in the form, and test data. Run SQL in Supabase under **SQL Editor → New query**: paste the contents of a file or a snippet below, then click **Run**.

## Suggested impacts

When someone types in a "Something else?" box, their suggestion is saved in the `impacts` table with `approved` unticked. It is hidden from the chart and the form until you approve it.

If someone types a suggestion that already exists (capitals ignored), it is added to the existing impact instead of creating a new one.

### See what's waiting

```sql
select i.id, i.label, i.created_at,
       count(r.id) as times_suggested,
       string_agg(distinct r.cut, ', ') as cuts
from impacts i
left join responses r on r.impact_id = i.id
where not i.approved
group by i.id
order by i.created_at desc;
```

Or open **Table Editor → impacts** and filter where `approved` is `false`.

### Approve

Tick `approved` in **Table Editor → impacts** and save. Within 30 seconds:

- it appears on the chart with its votes;
- it becomes a tick box under each cut it was suggested for.

It does not become a choice under other cuts. To offer it there too, see [Choices in the form](#choices-in-the-form).

### Reject

Delete the row in **Table Editor → impacts**. Its responses are deleted with it.

### Merge two similar impacts

One-time setup: run [supabase/add-merge-impacts.sql](supabase/add-merge-impacts.sql).

Then, to merge, put the impact to keep first and the one to fold into it second:

```sql
select merge_impacts('Quiet place to study', 'Study space');
```

It replies with how many responses it moved. The merge:

- moves every response for the second impact to the first, so their votes combine;
- keeps only one if the same person chose both for the same cut;
- moves the second impact's tick boxes to the first, and, if the first is approved, adds a tick box for each cut the second was suggested under;
- deletes the second impact.

Before merging:

- keep the approved one, or approve it straight afterwards; merging doesn't change `approved`;
- to rename the kept impact, edit its `label` in **Table Editor → impacts**;
- merging can't be undone, so check both first:

```sql
select i.label, i.approved, count(r.id) as responses
from impacts i left join responses r on r.impact_id = i.id
where i.label in ('Quiet place to study', 'Study space')
group by i.id;
```

Only you can run `merge_impacts` from the Supabase dashboard. Visitors to the site can't.

## Choices in the form

Each cut offers only the impacts listed for it in [src/data/options.csv](src/data/options.csv). To change them:

1. Edit `options.csv`, one `cut,impact` row per choice. Names must match exactly, including capitals, `&` and apostrophes. If saving from Excel, choose **CSV UTF-8**, then close Excel.
2. In the terminal, run `npm run seed`.
3. Run [supabase/update-options.sql](supabase/update-options.sql) in Supabase.

The form updates within 30 seconds. No redeploy is needed.

An impact must already exist and be approved in Supabase before it can be a choice. Rows naming an unknown impact are skipped.

## Testing

The form blocks repeat answers in two ways. To answer again while testing, clear both.

1. **Browser**: on the live page press **F12**, open **Console**, and run:
   ```js
   localStorage.removeItem("council-cuts-submitted")
   ```
2. **Database** (2-hour block on your internet connection):
   ```sql
   update submissions set network_hash = null;
   ```

## Before going public

Delete all test answers. This keeps the starting links, which aren't attached to a submission:

```sql
delete from submissions;
```

Also delete any test suggestions from **Table Editor → impacts**.

## Publishing changes to the site

Changes to the code or page text need `npm run deploy`. Changes made in Supabase (approvals, choices, merges) appear on the live site within 30 seconds without redeploying.
