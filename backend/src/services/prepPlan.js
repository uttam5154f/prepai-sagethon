export function buildPrepPlan(profile) {
  const role = profile.targetRole || "software engineer";
  const stacks = profile.techStacks?.length ? profile.techStacks : ["JavaScript", "React", "APIs"];
  const stackText = stacks.join(", ");

  return {
    roleTarget: role,
    technicalQuestions: [
      `Explain a production challenge you solved using ${stacks[0]}.`,
      `How would you debug a slow ${role} workflow end to end?`,
      `What tradeoffs matter when designing APIs for a ${role} product?`,
      `Describe how you test and ship changes safely in ${stackText}.`,
    ],
    behavioralQuestions: [
      "Tell me about a time you handled unclear requirements.",
      "Describe a conflict with a teammate and how you resolved it.",
      "Share a project where you improved quality or performance.",
    ],
    systemDesignQuestions: [
      `Design an interview preparation platform for thousands of ${role} candidates.`,
      "Design resume ingestion, scoring, and personalized question generation.",
    ],
    studyChecklist: [
      `Review core ${stackText} concepts.`,
      "Prepare three STAR stories with measurable outcomes.",
      "Practice explaining one project architecture clearly.",
      "Run one timed mock interview and review weak answers.",
    ],
  };
}
