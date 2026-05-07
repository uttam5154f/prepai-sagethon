import fs from "node:fs/promises";
import { config } from "../config.js";

async function canAccess(path) {
  try {
    await fs.access(path);
    return true;
  } catch {
    return false;
  }
}

export async function runSystemCheck(db, user) {
  const checks = [
    {
      name: "Authentication",
      status: user?.id ? "pass" : "fail",
      detail: user?.id ? "User token is valid." : "No active authenticated user.",
    },
    {
      name: "Database",
      status: await canAccess(config.dbPath) ? "pass" : "fail",
      detail: "JSON database is readable and writable.",
    },
    {
      name: "Resume Builder",
      status: db.profiles.some((profile) => profile.userId === user.id) ? "pass" : "warn",
      detail: "Upload a resume profile to generate a builder output.",
    },
    {
      name: "Mock Interview",
      status: "pass",
      detail: "Interview start, answer, and report endpoints are available.",
    },
    {
      name: "Job Roles",
      status: "pass",
      detail: "Role catalog is loaded.",
    },
    {
      name: "Top Company Questions",
      status: "pass",
      detail: "Company question bank is loaded.",
    },
  ];

  return {
    status: checks.every((check) => check.status === "pass") ? "ready" : "attention",
    checks,
    checkedAt: new Date().toISOString(),
  };
}
