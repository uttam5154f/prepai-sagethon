export const jobRoles = [
  {
    id: "frontend-engineer",
    title: "Frontend Engineer",
    stacks: ["React", "JavaScript", "CSS", "Testing"],
    rounds: ["JavaScript fundamentals", "React architecture", "UI debugging", "Behavioral"],
  },
  {
    id: "backend-engineer",
    title: "Backend Engineer",
    stacks: ["Node.js", "REST APIs", "Databases", "System Design"],
    rounds: ["API design", "Database modeling", "System design", "Debugging"],
  },
  {
    id: "full-stack-engineer",
    title: "Full Stack Engineer",
    stacks: ["React", "Node.js", "SQL", "Deployment"],
    rounds: ["Frontend", "Backend", "Product thinking", "System design"],
  },
  {
    id: "data-analyst",
    title: "Data Analyst",
    stacks: ["SQL", "Excel", "Dashboards", "Statistics"],
    rounds: ["SQL case", "Metrics", "Dashboard review", "Stakeholder communication"],
  },
  {
    id: "ai-engineer",
    title: "AI Engineer",
    stacks: ["Python", "LLMs", "Vector Search", "Evaluation"],
    rounds: ["ML fundamentals", "Prompting", "RAG design", "Model evaluation"],
  },
];

export const companyQuestions = [
  {
    company: "Google",
    questions: [
      "Design autocomplete for a global search product.",
      "Explain how you would debug a slow UI interaction.",
      "Tell me about a time you solved a problem with incomplete information.",
    ],
  },
  {
    company: "Amazon",
    questions: [
      "Describe a time you showed ownership beyond your assigned work.",
      "Design an order tracking notification system.",
      "How would you reduce API latency for a high-traffic page?",
    ],
  },
  {
    company: "Microsoft",
    questions: [
      "Design a collaborative document editing experience.",
      "How do you keep code maintainable across a large team?",
      "Tell me about a project where you improved customer experience.",
    ],
  },
  {
    company: "Meta",
    questions: [
      "Design a news feed ranking surface at a high level.",
      "How would you investigate a sudden engagement drop?",
      "Explain a technical tradeoff you made and what happened.",
    ],
  },
  {
    company: "TCS",
    questions: [
      "Explain your strongest project from resume to deployment.",
      "What is the difference between REST and GraphQL?",
      "Tell me about handling a client or requirement change.",
    ],
  },
];

export function roleByTitle(title) {
  return jobRoles.find((role) => role.title.toLowerCase() === String(title || "").toLowerCase()) || jobRoles[0];
}
