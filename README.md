# Council cuts interactive

A scrollytelling chart about the Palmerston North City Council (PNCC) proposed budget cuts, announced in December 2026. It shows what people said when asked why the affected community services, projects and facilities are important to them.

Each slide adds to the story. Readers step through with Back and Next, and can skip to the full chart to explore it themselves.

## What the chart shows

The chart is a circular network:

- **Outer dots** are the proposed cuts, arranged in coloured bands by group of cuts (community groups, community support and care, community hubs, public spaces and wildlife, events).
- **Circles in the middle** are the reasons people gave. A bigger circle means more people chose it.
- **Lines** link each cut to the reasons people chose for it. A thicker line means more people chose that reason for that cut.

The network stays in the same position on every slide. Only the text and what is highlighted change.

## The slides

The slides are defined in [src/data/steps.ts](src/data/steps.ts). Each one sets the text, what the chart focuses on, and what is visible.

1. Slides 1 to 6: the proposed cuts, group by group.
2. Slide 7: how the survey worked, with a link to the form.
3. Slide 8: a short tour of how to read the chart.
4. Slides 9 to 13: the reasons given for each group of cuts. Each opens with text in the middle of a faded chart, then the full chart appears.
5. Slide 14: the themes shared across several groups of cuts, shown one at a time and then all together to hover over.
6. Slide 15: the closing text.
7. Slides 16 to 20: what the 9 and 16 December council meetings decided, how the cuts would be reduced, how to have your say, and the full chart to explore.

On slides with an opening sequence, Next stays greyed out until the full chart shows.

## Data

The survey was open to friends, family and colleagues, so it is not a representative sample. It has 48 respondents.

- The chart reads the CSV files in [src/data/](src/data/) (cuts, votes, people and respondents, impacts and options).
- If Supabase is configured, the chart also loads live responses. Without it, the chart uses the CSV snapshot.
- Visitors were able to add their own response through the form in the app. New suggested reasons were held back until approved. See [MODERATION.md](MODERATION.md).
- The SQL for the database and the scripts that build the snapshot and seed data are in [supabase/](supabase/).

## How it works

- React 19 and TypeScript, built with Vite.
- D3 does the layout maths in [src/lib/layout.ts](src/lib/layout.ts). React renders the SVG in [src/components/ImpactNetwork.tsx](src/components/ImpactNetwork.tsx).
- `motion` animates the circles and lines.
- [src/App.tsx](src/App.tsx) controls the slides and the timed sequences on each one.
- [src/lib/theme.ts](src/lib/theme.ts) holds the colours and sizes.

## Running it

```
npm install
npm run dev
```

To use live data, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to a local `.env` file. It is ignored by git. `npm run snapshot` reads `.env.local`.
