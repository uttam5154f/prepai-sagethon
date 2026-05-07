export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export function parseList(value) {
  if (!value) return [];
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function latestProfile(db, userId) {
  return db.profiles.filter((profile) => profile.userId === userId).at(-1) || null;
}

export function userInterviews(db, userId) {
  return db.interviews
    .filter((interview) => interview.userId === userId)
    .map((interview) => ({
      id: interview.id,
      roleTarget: interview.roleTarget,
      score: interview.report?.overallScore || null,
      status: interview.status,
      createdAt: interview.createdAt,
    }))
    .reverse();
}

export function buildDashboard(db, user) {
  const profile = latestProfile(db, user.id);
  const reports = db.interviews
    .filter((interview) => interview.userId === user.id && interview.report)
    .map((interview) => ({
      interviewId: interview.id,
      roleTarget: interview.roleTarget,
      completedAt: interview.completedAt,
      ...interview.report,
    }))
    .reverse();

  return {
    user: publicUser(user),
    hasResume: Boolean(profile),
    latestProfile: profile,
    interviews: userInterviews(db, user.id),
    latestReport: reports[0] || null,
    reports,
  };
}
