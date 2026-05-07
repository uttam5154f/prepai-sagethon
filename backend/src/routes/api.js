import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { readBody, readJson, parseMultipart } from "../http/body.js";
import { ok, fail } from "../http/respond.js";
import { loadDb, saveDb } from "../storage/db.js";
import { hashPassword, requireUser, signToken, verifyPassword } from "../utils/auth.js";
import { buildDashboard, latestProfile, parseList, publicUser } from "../utils/profile.js";
import { buildPrepPlan } from "../services/prepPlan.js";
import { questionBank, scoreInterview } from "../services/interview.js";
import { buildResume } from "../services/resumeBuilder.js";
import { companyQuestions, jobRoles, roleByTitle } from "../services/catalog.js";
import { runSystemCheck } from "../services/systemCheck.js";

export async function handleApi(req, res, url) {
  if (req.method === "POST" && url.pathname === "/api/auth/signup") {
    const body = await readJson(req);
    if (!body.name || !body.email || !body.password) return fail(res, 400, "Name, email, and password are required.");
    if (body.password.length < 6) return fail(res, 400, "Password must be at least 6 characters.");

    const db = await loadDb();
    const email = String(body.email).toLowerCase().trim();
    if (db.users.some((user) => user.email === email)) return fail(res, 409, "An account with this email already exists.");

    const user = {
      id: crypto.randomUUID(),
      name: String(body.name).trim(),
      email,
      passwordHash: hashPassword(body.password),
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    await saveDb(db);
    return ok(res, { token: signToken(user.id), user: publicUser(user) }, 201);
  }

  if (req.method === "POST" && url.pathname === "/api/auth/login") {
    const body = await readJson(req);
    const db = await loadDb();
    const user = db.users.find((item) => item.email === String(body.email || "").toLowerCase().trim());
    if (!user || !verifyPassword(body.password || "", user.passwordHash)) return fail(res, 401, "Invalid email or password.");
    return ok(res, { token: signToken(user.id), user: publicUser(user) });
  }

  const auth = await requireUser(req, res);
  if (!auth) return null;
  const { db, user } = auth;

  if (req.method === "GET" && url.pathname === "/api/auth/me") return ok(res, { user: publicUser(user) });

  if (req.method === "GET" && url.pathname === "/api/dashboard") return ok(res, buildDashboard(db, user));

  if (req.method === "GET" && url.pathname === "/api/jobs/roles") return ok(res, { roles: jobRoles });

  if (req.method === "GET" && url.pathname === "/api/questions/top-companies") {
    return ok(res, { companies: companyQuestions });
  }

  if (req.method === "POST" && url.pathname === "/api/resume/upload") {
    const body = await readBody(req);
    const { fields, files } = parseMultipart(body, req.headers["content-type"] || "");
    const resume = files.resume;
    if (!resume) return fail(res, 400, "Resume file is required.");

    const storedName = `${Date.now()}-${crypto.randomUUID()}-${resume.filename}`;
    await fs.writeFile(path.join(config.uploadDir, storedName), resume.content);

    const profile = {
      id: crypto.randomUUID(),
      userId: user.id,
      resumeFile: {
        originalName: resume.filename,
        storedName,
        mimeType: resume.mimeType,
        size: resume.content.length,
      },
      resumeText: fields.resumeText || "",
      techStacks: parseList(fields.techStacks),
      previousRoles: parseList(fields.previousRoles),
      targetRole: fields.targetRole || "Software Engineer",
      yearsOfExperience: Number(fields.yearsOfExperience || 0),
      seniorityLevel: fields.seniorityLevel || "mid",
      createdAt: new Date().toISOString(),
    };
    db.profiles.push(profile);
    await saveDb(db);
    return ok(res, profile, 201);
  }

  if (req.method === "GET" && url.pathname === "/api/prep/plan") {
    const profile = latestProfile(db, user.id);
    if (!profile) return fail(res, 400, "Upload a resume before generating a prep plan.");
    return ok(res, buildPrepPlan(profile));
  }

  if (req.method === "GET" && url.pathname === "/api/resume/builder") {
    const profile = latestProfile(db, user.id);
    if (!profile) return fail(res, 400, "Upload a resume before using the resume builder.");
    return ok(res, buildResume(profile, user));
  }

  if (req.method === "POST" && url.pathname === "/api/interview/start") {
    const body = await readJson(req);
    const profile = latestProfile(db, user.id);
    if (!profile) return fail(res, 400, "Upload a resume before starting an interview.");
    const interview = {
      id: crypto.randomUUID(),
      userId: user.id,
      roleTarget: body.roleTarget || profile.targetRole || "Software Engineer",
      roleDetails: roleByTitle(body.roleTarget || profile.targetRole),
      status: "active",
      answers: [],
      createdAt: new Date().toISOString(),
    };
    db.interviews.push(interview);
    await saveDb(db);
    return ok(res, {
      interviewId: interview.id,
      roleTarget: interview.roleTarget,
      firstQuestion: `Let's begin for the ${interview.roleTarget} role. ${questionBank[0]}`,
      status: interview.status,
    });
  }

  const answerMatch = url.pathname.match(/^\/api\/interview\/([^/]+)\/answer$/);
  if (req.method === "POST" && answerMatch) {
    const body = await readJson(req);
    const interview = db.interviews.find((item) => item.id === answerMatch[1] && item.userId === user.id);
    if (!interview) return fail(res, 404, "Interview was not found.");
    if (interview.status === "completed") return fail(res, 400, "This interview is already completed.");
    if (!body.answer?.trim()) return fail(res, 400, "Answer is required.");

    const question = questionBank[interview.answers.length] || "Final reflection: what would you improve next time?";
    interview.answers.push({ question, answer: body.answer.trim(), createdAt: new Date().toISOString() });
    const nextQuestion = questionBank[interview.answers.length] || "";
    await saveDb(db);
    return ok(res, { nextQuestion, answered: interview.answers.length });
  }

  const endMatch = url.pathname.match(/^\/api\/interview\/([^/]+)\/end$/);
  if (req.method === "POST" && endMatch) {
    const interview = db.interviews.find((item) => item.id === endMatch[1] && item.userId === user.id);
    if (!interview) return fail(res, 404, "Interview was not found.");
    interview.status = "completed";
    interview.completedAt = new Date().toISOString();
    interview.report = scoreInterview(interview);
    await saveDb(db);
    return ok(res, interview.report);
  }

  const reportMatch = url.pathname.match(/^\/api\/interview\/([^/]+)\/report$/);
  if (req.method === "GET" && reportMatch) {
    const interview = db.interviews.find((item) => item.id === reportMatch[1] && item.userId === user.id);
    if (!interview) return fail(res, 404, "Interview was not found.");
    if (!interview.report) return fail(res, 400, "End the interview before opening the report.");
    return ok(res, {
      interviewId: interview.id,
      roleTarget: interview.roleTarget,
      completedAt: interview.completedAt,
      answers: interview.answers,
      ...interview.report,
    });
  }

  if (req.method === "GET" && url.pathname === "/api/interview/reports") {
    const reports = db.interviews
      .filter((interview) => interview.userId === user.id && interview.report)
      .map((interview) => ({
        interviewId: interview.id,
        roleTarget: interview.roleTarget,
        completedAt: interview.completedAt,
        answerCount: interview.answers.length,
        ...interview.report,
      }))
      .reverse();
    return ok(res, { reports });
  }

  if (req.method === "GET" && url.pathname === "/api/system/check") {
    return ok(res, await runSystemCheck(db, user));
  }

  return fail(res, 404, "API route was not found.");
}
