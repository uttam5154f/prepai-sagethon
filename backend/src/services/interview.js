export const questionBank = [
  "Walk me through your most relevant recent project.",
  "How do you break down an ambiguous technical problem?",
  "Describe a bug that was difficult to diagnose. What did you learn?",
  "How would you improve the reliability of a user-facing feature?",
  "Tell me about a time you received critical feedback.",
];

export function scoreInterview(interview) {
  const answerText = interview.answers.map((item) => item.answer).join(" ");
  const wordCount = answerText.split(/\s+/).filter(Boolean).length;
  const questionCoverage = Math.min(interview.answers.length / 5, 1);
  const depthScore = Math.min(wordCount / 220, 1);
  const overallScore = Math.max(45, Math.round((0.55 * depthScore + 0.45 * questionCoverage) * 100));

  return {
    overallScore,
    verdict:
      overallScore >= 80
        ? "Strong interview. Your answers show depth and structure."
        : overallScore >= 65
          ? "Solid foundation. Add sharper examples and measurable impact."
          : "Good start. Practice giving fuller answers with context, action, and result.",
    feedback: [
      "Use a clear situation, action, and result structure for behavioral answers.",
      "Add concrete metrics or outcomes when describing project impact.",
      "When answering technical questions, explain the tradeoff behind your choice.",
    ],
  };
}
