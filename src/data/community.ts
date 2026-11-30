/*
  Community templates and layouts (Community 1204:12827, Template details 1239:14313)
  Product config, made by the Casespace team | not user content and not sample data
  The Figma frames show designers' names and use counts: those need a shared backend, so nothing here invents people or numbers
  A template is a case study structure: its sections, and what the writer should cover in each one
  A layout changes how the case study reads in Preview and on the site: Text first, Visual first or Side by side
*/

export type CommunityCategory = "UX research" | "Product" | "Graphic" | "UI";
export const CATEGORIES: CommunityCategory[] = ["UX research", "Product", "Graphic", "UI"];

export type CaseStudyLayout = "Text first" | "Visual first" | "Side by side";

export type TemplateSection = { name: string; prompt: string };

export type CommunityItem = {
  id: string;
  kind: "Template" | "Layout";
  name: string;
  description: string;
  categories: CommunityCategory[];
  bestFor: string[];
  /** the case study's sections, in order (templates) */
  sections: TemplateSection[];
  /** how the article is laid out (layouts) */
  layout?: CaseStudyLayout;
  /** the pages shown under PAGES, each a group of sections */
  pages: string[];
};

const s = (name: string, prompt: string): TemplateSection => ({ name, prompt });

export const COMMUNITY: CommunityItem[] = [
  {
    id: "research-first",
    kind: "Template",
    name: "Research-first case study",
    description: "A case study structure that leads with interview questions and thematic analysis, then walks through decisions and outcome",
    categories: ["UX research", "Product"],
    bestFor: ["UX research", "Service design", "Early career"],
    pages: ["Cover", "Research", "Decisions", "Outcome"],
    sections: [
      s("Overview", "The problem, who it was for, the team and my role, in two or three lines"),
      s("Research", "What I asked, who I talked to and how many, from the interview notes"),
      s("What we heard", "The themes from the research, each with one real quote"),
      s("Key decisions", "Each design decision with the finding that led to it"),
      s("Solution", "What the final design does, screen by screen"),
      s("Outcome", "What changed, with numbers only if the files have them, and what I learned"),
    ],
  },
  {
    id: "process-diary",
    kind: "Template",
    name: "Process diary",
    description: "Tells the project in the order it happened, with the dead ends left in, so a reader sees how you think",
    categories: ["Product", "UX research"],
    bestFor: ["Class projects", "Hackathons"],
    pages: ["Cover", "Timeline", "Explorations", "Learnings"],
    sections: [
      s("Overview", "The brief and the time I had"),
      s("Week by week", "What happened in each phase, in order"),
      s("Explorations", "The directions I tried and why each one was dropped"),
      s("Key decisions", "The turning points and what they were based on"),
      s("What I learned", "What I would do differently next time"),
    ],
  },
  {
    id: "decision-led",
    kind: "Template",
    name: "Decision-led",
    description: "Built around three to five decisions, each with its reason, evidence and trade-off, the way hiring managers ask about them",
    categories: ["Product", "UI"],
    bestFor: ["Product design", "Interview prep"],
    pages: ["Cover", "Problem", "Decisions", "Outcome"],
    sections: [
      s("Overview", "The product, the problem and my role"),
      s("Problem", "What was going wrong and for whom, with evidence"),
      s("Key decisions", "Each decision: what I chose, why, the evidence and what I gave up"),
      s("Trade-offs", "What each choice cost and why it was worth it"),
      s("Outcome", "Results and what is next"),
    ],
  },
  {
    id: "team-project",
    kind: "Template",
    name: "Team project, my part",
    description: "Makes your own contribution clear on a team project without hiding your teammates",
    categories: ["Product", "UX research"],
    bestFor: ["Team projects", "Studio courses"],
    pages: ["Cover", "Role", "Decisions", "Outcome"],
    sections: [
      s("Overview", "The project and the team"),
      s("Team and my role", "Who did what, and the parts that were mine, from the contribution tags"),
      s("Problem", "What we set out to fix"),
      s("Key decisions", "The decisions I led or shaped, and the ones I supported"),
      s("Solution", "The final design"),
      s("Outcome", "What happened and what I learned working in a team"),
    ],
  },
  {
    id: "field-notes",
    kind: "Template",
    name: "Field notes",
    description: "For research-heavy work: context, field research, insights and recommendations, light on screens",
    categories: ["UX research"],
    bestFor: ["Ethnography", "Research roles"],
    pages: ["Cover", "Field work", "Insights", "Recommendations"],
    sections: [
      s("Overview", "The research question and why it mattered"),
      s("Context", "The setting and the people"),
      s("Field research", "Methods, sessions and what I observed"),
      s("Insights", "The patterns, each backed by quotes or observations"),
      s("Recommendations", "What the team should do next and why"),
    ],
  },
  {
    id: "ui-deep-dive",
    kind: "Template",
    name: "UI deep dive",
    description: "Shows the craft: the system, the key screens, states and accessibility",
    categories: ["UI", "Product"],
    bestFor: ["UI design", "Design systems"],
    pages: ["Cover", "System", "Key screens", "Outcome"],
    sections: [
      s("Overview", "The product and what the interface had to do"),
      s("Problem", "What was not working in the old interface"),
      s("Design system", "Type, color, components and why"),
      s("Key screens", "The main screens and their states"),
      s("Accessibility", "Contrast, focus, sizes and what I checked"),
      s("Outcome", "Results and what I would refine"),
    ],
  },
  {
    id: "brand-story",
    kind: "Template",
    name: "Brand story",
    description: "For identity and graphic work: the brief, concepts, the system and where it lives",
    categories: ["Graphic"],
    bestFor: ["Graphic design", "Branding"],
    pages: ["Cover", "Concepts", "System", "Applications"],
    sections: [
      s("Overview", "The client or brief and the audience"),
      s("Brief", "What the brand needed to say"),
      s("Concepts", "The directions explored and the one chosen"),
      s("Identity system", "Logo, type, color and rules"),
      s("Applications", "Where it shows up and how it holds up"),
    ],
  },
  {
    id: "text-first",
    kind: "Layout",
    name: "Text first",
    description: "Each section reads first, its screens follow | best when the reasoning is the story",
    categories: ["UX research", "Product"],
    bestFor: ["Research", "Long version"],
    layout: "Text first",
    pages: ["Cover", "Section", "Screens"],
    sections: [],
  },
  {
    id: "visual-first",
    kind: "Layout",
    name: "Visual first",
    description: "Screens lead each section, the text explains them | best for UI and visual work",
    categories: ["UI", "Graphic"],
    bestFor: ["UI design", "Short version"],
    layout: "Visual first",
    pages: ["Cover", "Screens", "Section"],
    sections: [],
  },
  {
    id: "side-by-side",
    kind: "Layout",
    name: "Side by side",
    description: "Text on the left, the screens it talks about on the right | best for decisions",
    categories: ["Product", "UI"],
    bestFor: ["Decisions", "Product design"],
    layout: "Side by side",
    pages: ["Cover", "Section and screens"],
    sections: [],
  },
];

export const findCommunity = (id: string | undefined) => COMMUNITY.find((t) => t.id === id);

/** the featured template changes every week, the same for everyone */
export function featuredThisWeek() {
  const week = Math.floor(Date.now() / (7 * 24 * 3600 * 1000));
  const templates = COMMUNITY.filter((t) => t.kind === "Template");
  return templates[week % templates.length];
}
