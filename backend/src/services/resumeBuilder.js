function splitLines(value) {
  return String(value || "")
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function buildResume(profile, user) {
  const role = profile.targetRole || "Software Engineer";
  const stacks = profile.techStacks?.length ? profile.techStacks : ["React", "Node.js", "REST APIs"];
  const previousRoles = profile.previousRoles?.length ? profile.previousRoles : ["Developer"];
  const resumeSignals = splitLines(profile.resumeText);

  return {
    candidate: user.name,
    targetRole: role,
    headline: `${role} focused on ${stacks.slice(0, 3).join(", ")}`,
    summary: [
      `${profile.seniorityLevel || "Mid"} level candidate with ${profile.yearsOfExperience || 0}+ years of experience.`,
      `Comfortable building practical products with ${stacks.join(", ")}.`,
      "Prepared for technical, behavioral, and role-specific interview rounds.",
    ],
    skills: stacks,
    experience: previousRoles.map((title, index) => ({
      title,
      company: index === 0 ? "Recent Experience" : "Previous Experience",
      bullets: [
        `Built and improved features aligned with ${role} responsibilities.`,
        `Used ${stacks[index % stacks.length]} to deliver maintainable, testable work.`,
        "Collaborated across planning, implementation, testing, and release.",
      ],
    })),
    projects: [
      {
        name: `${role} Portfolio Project`,
        bullets: [
          `Created a production-style workflow using ${stacks.slice(0, 2).join(" and ")}.`,
          "Added clean API integration, error states, and measurable user outcomes.",
        ],
      },
      {
        name: "Interview Preparation System",
        bullets: [
          "Organized resume signals into role-specific practice plans.",
          "Tracked mock interview answers and generated improvement feedback.",
        ],
      },
    ],
    improvements: [
      "Add numbers for project impact, such as performance, users, revenue, or time saved.",
      "Keep every bullet action-oriented and tied to the target role.",
      "Prepare one story for ownership, one for debugging, and one for teamwork.",
    ],
    extractedSignals: resumeSignals.slice(0, 8),
    updatedAt: new Date().toISOString(),
  };
}
