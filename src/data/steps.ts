import type { Focus } from "../lib/layout";

export type Step = { text?: string; focus: Focus; reveal: boolean; original?: boolean; showGroups?: string[]; above?: boolean; explore?: boolean };

const links = (text: string, focus: Focus): Step => ({ text, focus, reveal: true, above: true });

const group = (name: string, text: string) => links(text, { type: "loss", name });

export const steps: Step[] = [
  {
    text: "In December 2026, Palmerston North City Council (PNCC) proposed $16 million of cuts.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: [],
  },
  {
    text: "The first group is community groups. These are the Youth Council and four reference groups, for older people, disabled people, Pasifika communities and local heritage. All five would be discontinued. The original proposed change is in brackets.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups"],
  },
  {
    text: "Next is community support and care. The Age Friendly and Welcoming Communities programmes, the Companion Card and community funds would be removed or discontinued, and the social housing rent cap would rise to 30% of income.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups","Community support & care"],
  },
  {
    text: "Finally, public spaces and wildlife covers Wildbase Recovery, the Esplanade aviaries, Placemaking, reserve and river maintenance and sportsfield maintenance.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups","Community support & care","Community hubs"],
  },
  {
    text: "Next are community hubs. The Awapuni, Roslyn and Te Pātikitiki libraries, Youth Space and Blueprint Makerspace would all have closed.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups","Community support & care","Community hubs","Events"],
  },
  {
    text: "Then events. Six annual events, from Waitangi Day to Remembrance Day, would be removed, along with Summer Shakespeare.",
    focus: null,
    reveal: false,
    original: true,
    showGroups: ["Community groups","Community support & care","Community hubs","Events","Public spaces & wildlife"],
  },
  {
    text: "On the 3 December I asked my family, friends (and their friends), and colleagues if they would be willing to fill out a form (linked at the bottom of this webpage), asking why these community services, projects and facilities were important to them (or people they know) and/or how the proposed cuts might affect them and others around them. 48 people responded.",
    focus: null,
    reveal: false,
  },
  links(
    "Some of the same themes came up across different groups of cuts, such as friendship and connection, improved wellbeing and mental health, and somewhere to belong. They show how much these services, projects and facilities mean to the people of Palmerston North and the wider Manawatū. I believe that if these proposed cuts go ahead Palmerston North would lose its heart and community feel.",
    { type: "shared", name: "shared" },
  ),
  group(
    "Community groups",
    "The reference groups connect the council with people in particular communities or demographics. For example, older people, disabled people, Pasifika communities and local heritage. You can find out more about the PNCC reference groups [here](https://www.pncc.govt.nz/Community/Community-projects-and-programmes/Community-reference-groups). The Youth Council represents young people (12-24 years) from around Palmerston North. All five would be discontinued if the proposed cuts go ahead. They are important to people because they enable them to be heard, somewhere to belong, and an inclusive community.",
  ),
  group(
    "Community support & care",
    "The Age Friendly and Welcoming Communities programmes (for older residents and newcomers) would be removed. So would the Companion Card, which gives a disabled person's support person free entry at participating venues. The social housing rent cap would rise from 25% to 30% of income. Community funds would also be removed or reduced. These are important for getting help when life is hard, creating opportunities, helping people stay active, reducing financial stress, enabling participation in activities and reducing food insecurity. One person said the social housing rent cap is essential for our immigrant, disabled and ageing population, and another has friends who would suffer if it rose. Someone else was glad to know that people are looking out for older people.",
  ),
  group(
    "Community hubs",
    "The libraries, Youth Space and Blueprint have been saved. Blueprint is the City Library's makerspace on The Square, with tools such as laser cutters, sewing gear and a woodworking area. These hubs are important as somewhere to learn, to belong, and to be safe. The libraries are also valued for free tech help, Blueprint as an affordable place with useful tools anyone can use, and Youth Space for reducing youth offending. One person wrote that no library should close because they are essential, and another that Youth Space was a great place for their kids and friends to hold a meeting.",
  ),
  group(
    "Events",
    "Six annual events, from Waitangi Day to Remembrance Day, would be removed. Summer Shakespeare would be removed too. They are important for bringing friendship and connection, free things to do, and fun. They also honour the fallen, celebrate Māori and other cultures, and bring business to the city. These events also give people somewhere to belong. Waitangi Day was described as a commitment to Te Tiriti and a chance to learn, the Festival of Colours as a celebration of our diverse population, and for Remembrance Day someone wrote 'Lest we forget'. Summer Shakespeare was described as a great family activity and a creative opportunity for locals, and for some people it may be the only opportunity to see theatre.",
  ),
  group(
    "Public spaces & wildlife",
    "Wildbase Recovery, where native wildlife recover after hospital care, and the Esplanade aviaries have been saved. Placemaking, the council programme that helps residents shape public spaces with things like murals, parklets, berm gardens and local markets, would still be discontinued. Reserve and river maintenance and sportsfield maintenance could still be reduced. These places are important for experiencing nature, caring for wildlife, staying active, and having somewhere to play and belong. Wildbase was also described as a showcase of Palmy's eco commitment and a great advert for the city, and the aviaries as a very family friendly activity. Reserve and river maintenance matters for preserving nature and supporting our unique environment, and sportsfield maintenance was described as a must for all ages.",
  ),
  {
    text: "The good news is that at the 5 December PNCC meeting the Awapuni, Roslyn and Te Pātikitiki libraries, Youth Space, Blueprint Makerspace, Wildbase Recovery and the Esplanade aviaries were removed from proposed budget cuts.",
    focus: { type: "saved", name: "saved" },
    reveal: false,
  },
  {
    text: "This is the full picture, with all the services, projects and facilities from the original proposal together. The circles show why they are important to people, and how the proposed cuts might affect them and others around them. Some have since been saved and others are still proposed, but many of the same themes connect them. A thicker line means more people link that cut to that impact, and a bigger circle means more people would feel it. Hover over an impact to see its cuts. Click a band or a cut to zoom in.",
    focus: null,
    reveal: true,
    above: true,
    explore: true,
  },
];
