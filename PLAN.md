# Plan: council-cuts-interactive — a public, live version of the impact network

## Context
The R network (`council-budget-cuts/code/05_impact_network.R`) shows Sara's early thoughts on how the proposed Palmerston North cuts would affect people. She wants Palmy locals to add their own responses, with the chart updating as they do: threads thicken and impact circles grow as more people link a cut to a loss. A static ggplot can't do that, so this becomes a web app: **Vite + React + TypeScript + D3 (maths) + Motion (animation)**, hosted free on **GitHub Pages**, with responses stored in **Supabase**.

Decisions made: the project sits **next to** the R project; storage is **Supabase**; people **pick a cut, tick impacts, and can suggest a new impact** (hidden until Sara approves it); the stack is **lean** (plain CSS, no shadcn/Tailwind). Fonts are **Baloo 2** (titles) and **Nunito** (everything else), self-hosted.

## Step 1 — Scaffold (do first, on approval)
In `D:\visual_portfolio\2026\`:
- `npm create vite@latest council-cuts-interactive -- --template react-ts`
- Install: `d3 @types/d3 motion @supabase/supabase-js @fontsource/baloo-2 @fontsource/nunito`
- `vite.config.ts`: `base: "/council-cuts-interactive/"`
- Copy `C:\Users\Sara\.claude\skills\d3\` into `council-cuts-interactive/.claude/skills/d3/` (as the new-dataviz-project skill asks).
- `.github/workflows/deploy.yml`: build and deploy to Pages on every push to `main`, reading `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from repo secrets.
- `.env.example` (committed) and `.env.local` (gitignored) for the two Supabase keys.
- Copy the starting data, `post_cuts.csv` → `src/data/cuts.ts` (typed array: name, status, group) and `votes.csv` → `supabase/seed.sql`.
- Default page: title, subtitle and a placeholder where the chart will go. `npm run build` must pass.
- `git init` and a first commit. There's no `gh` CLI, so Sara creates the GitHub repo and pushes.

## Step 2 — Supabase (`supabase/schema.sql`, which Sara pastes into the SQL editor)
- `impacts(id, label, approved bool default false, created_at)`, seeded with the 13 current impacts as `approved = true`.
- `responses(id, cut text, impact_id → impacts, source text default 'public', created_at)`: one row per ticked cut–impact pair. The 78 links from `votes.csv` are seeded with `source = 'author'`.
- View `link_counts`: `cut, impact, n` counting only approved impacts. The app reads this, not the raw rows.
- Row-level security for anonymous visitors: they can **insert** responses, and can insert impacts only with `approved = false`. They can **read** the view and approved impacts. No updates or deletes.
- Moderation: Sara ticks `approved` in Supabase's Table Editor. Responses already linked to that impact then count straight away.
- Realtime is switched on for `responses`, so open pages refresh when anyone submits.

## Step 3 — Chart (port of the R layout to D3 maths + React rendering, following the d3 skill)
- `src/lib/layout.ts`, pure functions mirroring `05_impact_network.R`:
  - cut ring positions with group gaps (R `outer`: `step`, `pos`, `angle`);
  - bands built with `d3.arc()` (R `bands`, `geom_arc_bar`), group names on curved `<textPath>`;
  - impact radius with a floor, `max(node_min, node_max·√(n/max))` (R `hubs`);
  - impact placement with `d3.forceSimulation` + `forceCollide` from a seeded random start (`d3.randomLcg`), replacing `circleRepelLayout`;
  - threads as quadratic curves from the band's inner edge to the impact circle's edge (R `curves`);
  - label angle and anchor flipping (R `text_angle`, `text_hjust`).
- `src/components/ImpactNetwork.tsx` (takes width/height) + `ResponsiveImpactNetwork` using `src/hooks/use-dimensions.ts` (from the d3 skill).
- Colours, sizes and fonts are taken from the R script's settings (`loss_colours`, `bg_col`, `impact_col`, etc.) in `src/lib/theme.ts`.
- Motion springs animate thread width and circle size when counts change. Hovering a cut or impact highlights its threads.

## Step 4 — Response form and page
- `src/components/ResponseForm.tsx`:
  1. choose a cut (grouped by band);
  2. tick one or more approved impacts;
  3. optionally write an "Other" impact (max 60 characters, saved as pending);
  4. submit, then a thank-you message, with their threads highlighted.
- Light spam guard for v1: one submission per cut per browser (`localStorage`), plus a page note that this is not a scientific survey. A Cloudflare Turnstile check can be added later.
- `src/hooks/use-responses.ts`: fetches `link_counts` + approved impacts, and listens for realtime inserts.
- `App.tsx`: title (Baloo 2), the R subtitle text (early thoughts + invitation), chart, form, and a footer with the data source (council agenda, 9 Dec 2026), the line "Starting links are the author's early thoughts", and a privacy line ("No names or emails are collected").

## Step 5 — Keep the figure visible when Supabase is quiet
The page on GitHub Pages never sleeps, but a free Supabase project pauses after about a week without activity. While it's paused the live data can't load, so:
1. **Fallback data built into the site.** `src/data/snapshot.json` holds the latest `link_counts` and approved impacts. The chart draws from it straight away, then swaps to live Supabase data if the request succeeds. If Supabase is paused or unreachable, visitors still see the figure, and the form shows a note that responses are closed for now. A `npm run snapshot` script (reading the anon key from `.env.local`) refreshes the file; run it before each deploy.
2. **Keep-awake workflow.** `.github/workflows/keep-awake.yml` runs on a schedule (every 3 days) and makes one read request to the `link_counts` view using the repo secrets, so the project never counts as inactive. It can also be run by hand from the Actions tab.
3. **Freeze when the consultation closes.** Run `npm run snapshot` one last time, set `VITE_RESPONSES_OPEN=false` so the app skips Supabase and hides the form, and deploy. The figure then stays up permanently from `snapshot.json`. Disable the keep-awake workflow, export the `responses` and `impacts` tables to CSV for the R project, and pause or delete the Supabase project. (Check Supabase's current rules on how long a paused free project can be restored.)

## Manual steps for Sara
1. Create a free Supabase project, run `schema.sql` then `seed.sql`, and copy the URL and anon key into `.env.local`.
2. Create the GitHub repo `council-cuts-interactive` and push. Add the two keys as repo secrets. Set **Settings → Pages → Source: GitHub Actions**.

## Verification
- `npm run dev`: the chart renders the 27 cuts and 13 impacts, matching the R output's layout and colours.
- Submit a response, and the counts and the animation update. Open a second browser window and confirm it updates live.
- Submit an "Other" impact, and confirm it stays hidden until `approved` is ticked in Supabase, then appears.
- Try an update or delete with the anon key (Supabase SQL or a curl call): it should be refused.
- Pause the Supabase project (or point the app at a wrong URL locally): the chart still draws from `snapshot.json` and the form shows the closed note.
- Run the keep-awake workflow by hand from the Actions tab and check it succeeds.
- With `VITE_RESPONSES_OPEN=false`, the network tab shows no Supabase requests and the form is hidden.
- `npm run build` passes. After pushing, the Pages URL loads with fonts self-hosted (no Google Fonts requests), and it works on a phone.
