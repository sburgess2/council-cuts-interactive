import type { Focus } from "../lib/layout";

export type Step = { text?: string; focus: Focus; reveal: boolean; original?: boolean; showGroups?: string[]; hideLinks?: boolean; note?: string; source?: string; heading?: string; showForm?: boolean; above?: boolean; explore?: boolean; outcomes?: boolean; closingOnly?: boolean; hideLines?: boolean; hideClick?: boolean; hint?: string; dimmed?: boolean; introOnly?: boolean; tour?: { text: string; target?: string; place: "tl" | "beside" | "tr" | "above" }[]; tourPart?: number; extraMs?: number; corners?: [string, string] };

const links = (text: string, focus: Focus): Step => ({ text, focus, reveal: true, above: true });

const group = (name: string, text: string, corners?: [string, string], hint?: string): Step => ({ ...links(text, { type: "loss", name }), corners, hint });

export const steps: Step[] = [
  {
    text: "In November 2026, some councillors proposed finding $16 million to cut from the Palmerston North City Council (PNCC) budget. The proposed cuts across community services, projects and facilities were released on 4 December 2026. Many of these cuts would affect the everyday lives of the people of Palmerston North.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: [],
  },
  {
    text: "The proposal included cutting the Youth Council and the four community reference groups. These reference groups connect the council with particular communities. You can find out more on the [PNCC community reference groups page](https://www.pncc.govt.nz/Community/Community-projects-and-programmes/Community-reference-groups).",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups"],
  },
  {
    text: "The proposal also included cutting funding for supporting and caring for our community and the social housing rent cap would rise to 30% of income. The Age Friendly and Welcoming Communities programmes are for older residents and newcomers, and the Companion Card gives a disabled person's support person free entry at participating venues.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups","Community support & care"],
  },
   {
    text: "And the Awapuni, Roslyn and Te Pātikitiki libraries, Youth Space and Blueprint Makerspace (a free workshop with fabrication technologies and design software) would all close.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups","Community support & care","Community hubs"],
  },
   {
    text: "The proposal also included reducing sportsfield and reserve maintenance, discontinuing Placemaking, as well as closing Wildbase Recovery and the Esplanade aviaries. Placemaking is a council programme that helps residents shape public spaces with things like murals, berm gardens and local markets.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups","Community support & care","Community hubs","Public spaces & wildlife"],
  },
  {
    text: "Palmerston North has many council-funded events. Six annual events would be removed, along with Summer Shakespeare (theatre in the Esplanade Rose Gardens).",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups","Community support & care","Community hubs","Public spaces & wildlife","Events"],
  },
  {
    text: "On 6 December I asked my family, friends and colleagues to fill out a form (the link is at the bottom of this webpage). The form asked why these community services are important to them, and how the proposed cuts might affect them (or people they know).\n**48 people responded.**",
    focus: null,
    reveal: false,
    note: "This was a small group of people who chose to respond, so it is not a representative survey.",
    showForm: true,
  },
  {
    text: "When responding, people either selected a reason or added their own for why these services, projects and facilities were important.",
    tour: [
      { text: "Each circle is one reason.", place: "tl" },
      { text: "Colours show which groups of cuts people linked it to.", target: "Free things to do", place: "beside" },
      { text: "Bigger circle = more people chose it.", target: "@biggest", place: "tr" },
      { text: "Hover over a small circle to read it.", target: "@smallest", place: "above" },
    ],
    focus: null,
    reveal: true,
    original: true,
    hideLinks: true,
    above: true,
    showForm: true,
    extraMs: 1000,
  },
  group(
    "Community groups",
    "Seven reasons were given for why the community groups are important.",
    [
      "Lines link each cut to the reasons people chose for it. A thicker line means more people chose it.",
      "Click a cut, such as Youth Council, to see just that one.",
    ],
  ),
  group(
    "Community support & care",
    "Thirteen reasons were given for why community support and care services are important.",
    undefined,
    "Hover over a circle to read it.",
  ),
  { ...group(
    "Community hubs",
    "Eighteen reasons were given for why the community hubs are important.",
  ), introOnly: true },
  { ...group(
    "Public spaces & wildlife",
    "Eighteen reasons were given for why public spaces, Wildbase and the aviaries are important.",
  ), introOnly: true, extraMs: 1000 },
  { ...group(
    "Events",
    "Sixteen reasons were given for why community events are important.",
  ), introOnly: true, extraMs: 1000 },
  {
    ...links(
    "Some of the **same themes** came up across different groups of cuts.",
    { type: "shared", name: "shared" },
    ),
    above: false,
  },
  {
    text: "Together these themes show how much these services mean to the people of Palmerston North and the wider Manawatū. I believe that if these cuts had gone ahead Palmerston North would lose its heart and community feel.",
    focus: { type: "shared", name: "shared" },
    reveal: true,
    above: false,
    closingOnly: true,
  },
  {
    text: "The good news is that at the PNCC meeting on 9 December the Awapuni, Roslyn and Te Pātikitiki libraries, Youth Space, Blueprint Makerspace, Wildbase Recovery and the Esplanade aviaries were removed from the proposed budget cuts.",
    focus: { type: "saved", name: "saved" },
    reveal: false,
    source: "Source: Facebook pages of Councillors Brent Barrett and Lorna Johnson",
  },
  {
    text: "And at the PNCC meeting on 16 December councillors decided not to cut the Youth Council, the reference groups, Placemaking, some of our city events, the Welcoming Communities and Age Friendly programmes, the Companion Card and some community grants. However, the budgets for some of these items could be reduced.",
    focus: { type: "kept", name: "kept" },
    reveal: false,
    source: "Source: Facebook pages of Councillors Brent Barrett and Lorna Johnson",
  },
  {
    text: "Some services would be kept, but with a reduced budget. For example: \n**5–10% cuts** in community funds, for example Te Manawa, the Art Event Fund and the Community-Led Initiatives Fund, \n**10% cuts** to Placemaking, Blueprint Makerspace, city events and sportsfield maintenance. \n\nSome **costs would go up**, including social housing rents, rubbish bags and parking.",
    focus: { type: "reduced", name: "reduced" },
    reveal: false,
    source: "Source: Facebook pages of Councillors Brent Barrett and Lorna Johnson",
  },
  {
    text: "These are proposals for how to reduce the budget, so your voice still matters. Formal submissions are expected to open in March 2027. Please make a formal submission when they open. In the meantime you can email the [councillors](https://www.pncc.govt.nz/Council/About-Council/Elected-members) directly.",
    focus: null,
    reveal: false,
    outcomes: true,
  },
  {
    text: "This is the full picture. You can hover over the circles or click on the bands to explore how these 48 people felt about the funding cuts.",
    focus: null,
    reveal: true,
    above: true,
    explore: true,
    showForm: true,
  },
];
