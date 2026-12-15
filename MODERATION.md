# Moderating the council cuts chart

How to manage suggested impacts, the choices in the form, and test data. Run SQL in Supabase under **SQL Editor → New query**: paste the contents of a file or a snippet below, then click **Run**.

## Suggested impacts

When someone types in a "Something else?" box, their suggestion is saved in the `impacts` table with `approved` and `offered` both unticked. It is hidden from the chart and the form until you approve it.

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

The `impacts` table has two tick boxes. They do different jobs:

| Tick box | What it does |
|---|---|
| `approved` | Puts the impact on the chart, with its votes. |
| `offered` | Also adds it as a tick box in the form, under each cut it was suggested for. |

Open **Table Editor → impacts**, double-click the cell and choose TRUE, then save. Changes show on the live site within 30 seconds.

- To show an impact on the chart only, tick `approved`.
- To show it on the chart and offer it in the form, tick both. Tick `approved` first. Ticking `offered` alone gives an error.
- Unticking `offered` removes its tick boxes from the form. Its votes stay on the chart.

Once an impact is offered, anyone who types the same suggestion under another cut also adds it as a tick box under that cut. It doesn't appear under other cuts by itself. To offer it under cuts yourself, see [Choices in the form](#choices-in-the-form).

Offering impacts makes them more likely to be chosen than ones people type in, so it can be worth holding back on offering many.

One-time setup for this: run [supabase/add-offered.sql](supabase/add-offered.sql). It replaces the older approval setup, so you don't need `add-approval-trigger.sql` or `approved-to-options.sql` any more. Run it once only. Running it again gives an "already exists" error.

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
- if the first is offered, moves the second impact's tick boxes to the first and adds a tick box for each cut the second was suggested under;
- deletes the second impact.

Before merging:

- keep the one that is approved and offered, or tick those boxes straight afterwards; merging doesn't change `approved` or `offered`;
- to rename the kept impact, edit its `label` in **Table Editor → impacts**;
- merging can't be undone, so check both first:

```sql
select i.label, i.approved, i.offered, count(r.id) as responses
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

An impact must already exist and be approved in Supabase before it can be a choice. Run [supabase/add-offered.sql](supabase/add-offered.sql) before using `update-options.sql`. Rows naming an unknown impact are skipped.

## Testing

The form blocks repeat answers in two ways. To see the questions again on your own computer, clear both, then refresh.

1. **Browser** (this block also clears by itself after 2 hours): on the live page press **F12**, click the **Console** tab, type the line below and press **Enter**. If Chrome asks you to type `allow pasting` before it accepts pasted text, type that first.
   ```js
   localStorage.removeItem("council-cuts-submitted")
   ```
2. **Database** (the block on your internet connection, which clears by itself after 2 hours). In Supabase, open **SQL Editor → New query**, paste this and click **Run**:
   ```sql
   update submissions set network_hash = null;
   ```
3. **Refresh** the page with **Ctrl+F5**. The form should be back.

This only resets the block. Your earlier test answers stay in the chart until you delete them (see [Before going public](#before-going-public)).

Other ways to test without clearing anything:

- Open the page in a private (incognito) window. This gets past the browser block but not the connection block.
- Use your phone on mobile data. This is a different connection and a different browser, so both blocks are skipped.

## Before going public

Delete all test answers. This keeps the starting links, which aren't attached to a submission:

```sql
delete from submissions;
```

Also delete any test suggestions from **Table Editor → impacts**.

`delete from submissions;` removes every visitor's answers, including friends' and family's. To delete only some, find them first by time, then delete by id:

```sql
select id, created_at, area,
       (select count(*) from responses r where r.submission_id = s.id) as answers
from submissions s
order by created_at;
```

```sql
delete from submissions where id in (1, 2);
```

Times in the table are UTC. In December, New Zealand is 13 hours ahead.

### Remove the starting links

The starting links are your own early thoughts, not visitors' answers. They stay on the chart, and each counts as one person on every impact it links to. To remove them and show only visitors' answers:

```sql
delete from responses where source = 'author';
```

This can't be undone. [supabase/seed.sql](supabase/seed.sql) can restore them, and `src/data/votes.csv` still holds them. Impacts left with no links drop off the chart.

If you keep them, say so on the page. The footer line about them was removed, so visitors can't tell your links from locals' answers.

## Publishing changes to the site

Changes to the code or page text need `npm run deploy`. Changes made in Supabase (approvals, choices, merges) appear on the live site within 30 seconds without redeploying.
