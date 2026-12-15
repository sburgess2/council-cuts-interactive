import type { Focus } from "../lib/layout";

export type Step = { text?: string; focus: Focus; reveal: boolean; original?: boolean; showGroups?: string[]; hideLinks?: boolean; note?: string; heading?: string; showForm?: boolean; above?: boolean; explore?: boolean };

const links = (text: string, focus: Focus): Step => ({ text, focus, reveal: true, above: true });

const group = (name: string, text: string): Step => ({ ...links(text, { type: "loss", name }), heading: name });

export const steps: Step[] = [
  {
    text: "In December 2026, Palmerston North City Council (PNCC) proposed $16 million of cuts across community services, projects and facilities. Many of these cuts would affect the everyday lives of the people of Palmerston North.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: [],
  },
  {
    text: "The proposed cuts include discontinuing the Youth Council and the four community reference groups. The reference groups connect the council with particular communities or demographics, such as older people, disabled people and Pasifika communities, and with local heritage groups and experts. You can find out more about the PNCC reference groups [here](https://www.pncc.govt.nz/Community/Community-projects-and-programmes/Community-reference-groups). The Youth Council represents young people (12-24 years) from around Palmerston North.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups"],
  },
  {
    text: "The proposed cuts also include programmes and funding that are important for supporting and caring for our community. The Age Friendly and Welcoming Communities programmes, the Companion Card and community funds would be removed or discontinued, and the social housing rent cap would rise to 30% of income.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups","Community support & care"],
  },
   {
    text: "It was originally proposed that the Awapuni, Roslyn and Te Pātikitiki libraries, Youth Space and Blueprint Makerspace (a free workshop with fabrication technologies and design software) would all close (more on these later).",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups","Community support & care","Community hubs"],
  },
   {
    text: "The proposal also included reducing sportsfield and reserve maintenance, discontinuing Placemaking, closing Wildbase Recovery and demolishing the Esplanade aviaries. Wildbase Recovery is where native wildlife recover after hospital care. Placemaking is a council programme that helps residents shape public spaces with things like murals, berm gardens and local markets.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups","Community support & care","Community hubs","Public spaces & wildlife"],
  },
  {
    text: "Palmerston North has many free events throughout the year as a way of bringing the city together to celebrate. Six annual events would be removed, along with Summer Shakespeare (theatre in the Esplanade Rose Gardens).",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups","Community support & care","Community hubs","Public spaces & wildlife","Events"],
  },
  {
    text: "On 6 December I began asking my family, friends (and their friends), and colleagues if they would be willing to fill out a form (the link is at the bottom of this webpage), asking why these community services, projects and facilities were important to them (or people they know) or how the proposed cuts might affect them and others around them.\n**48 people responded.**",
    focus: null,
    reveal: false,
    note: "This was a small group of people who chose to respond, so it is not a representative survey.",
    showForm: true,
  },
  {
    text: "When responding, people either selected a reason or added their own for why these services, projects and facilities were important. Each circle is one reason. The colours around a circle show which groups of cuts people linked it to. The bigger the circle, the more people selected it. Hover over a small circle to read it.",
    focus: null,
    reveal: true,
    original: true,
    hideLinks: true,
    above: true,
    showForm: true,
  },
  group(
    "Community groups",
    "Seven reasons were given for why the community groups are important. The lines link each proposed funding cut to the circles people chose for it. A thicker line means more people linked that cut to that reason. Click on a proposed funding cut to see just that one. The reference groups and the Youth Council are important to people because they let people be heard, give them somewhere to belong, and help build an inclusive community.",
  ),
  group(
    "Community support & care",
    "The Age Friendly and Welcoming Communities programmes are for older residents and newcomers, and the Companion Card gives a disabled person's support person free entry at participating venues. These programmes and funds are important for getting help when life is hard, reducing financial stress and food insecurity, and enabling people to take part. One person said the social housing rent cap is 'essential for our immigrant, disabled and ageing population'. Someone else was glad to know that people are looking out for older people.",
  ),
  group(
    "Community hubs",
    "The libraries, Youth Space and Blueprint are important as somewhere to learn, to belong, and to be safe. The libraries are also valued for free tech help. Blueprint Makerspace has useful tools that anyone can use. One person wrote that no library should close because they are essential, and another that Youth Space was a great place for their kids and friends to hold a meeting.",
  ),
  group(
    "Public spaces & wildlife",
    "Public spaces, Wildbase and the aviaries are important for experiencing nature, caring for wildlife, staying active, and having somewhere to play and belong. Wildbase was also described as a showcase of Palmy's eco commitment and a great advert for the city, and the aviaries as a very family-friendly activity. Reserve and river maintenance matters for preserving nature and supporting our unique environment, and sportsfield maintenance was described as 'a must for all ages'.",
  ),
  group(
    "Events",
    "These events are important for bringing friendship and connection, free things to do, and fun. They also give people somewhere to belong, honour the fallen, celebrate Māori and other cultures, and bring business to the city. Waitangi Day was described as a commitment to Te Tiriti and a chance to learn, and for Remembrance Day someone wrote 'Lest we forget'. Summer Shakespeare was described as a great family activity, and for some people it may be the only opportunity to see theatre.",
  ),
  links(
    "Some of the same themes came up across different groups of cuts, such as friendship and connection, improved wellbeing and mental health, and somewhere to belong. They show how much these services, projects and facilities mean to the people of Palmerston North and the wider Manawatū. I believe that if these proposed cuts go ahead Palmerston North would lose its heart and community feel.",
    { type: "shared", name: "shared" },
  ),
  {
    text: "The good news is that at the PNCC meeting on 9 December the Awapuni, Roslyn and Te Pātikitiki libraries, Youth Space, Blueprint Makerspace, Wildbase Recovery and the Esplanade aviaries were removed from the proposed budget cuts.",
    focus: { type: "saved", name: "saved" },
    reveal: false,
  },
  {
    text: "The budget will continue to be debated on 16 December, and formal submissions are expected to open in March 2027, but there is no official date yet. In the meantime you can email the [councillors](https://www.pncc.govt.nz/Council/About-Council/Elected-members) directly.",
    focus: null,
    reveal: false,
  },
  {
    text: "People can hover over the circles or click on the bands to explore how these 48 people felt about the funding cuts.",
    focus: null,
    reveal: true,
    above: true,
    explore: true,
    showForm: true,
  },
];
