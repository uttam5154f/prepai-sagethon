import { spawn } from "node:child_process";

const port = 5055;
const baseUrl = `http://localhost:${port}`;
const server = spawn("node", ["backend/server.js"], {
  env: { ...process.env, PORT: String(port), AUTH_SECRET: "smoke-test-secret" },
  stdio: ["ignore", "pipe", "pipe"],
});

let output = "";
server.stdout.on("data", (chunk) => {
  output += chunk.toString();
});
server.stderr.on("data", (chunk) => {
  output += chunk.toString();
});

function stopServer() {
  if (!server.killed) server.kill("SIGTERM");
}

async function waitForServer() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }

  throw new Error(`Backend did not start.\n${output}`);
}

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const payload = await response.json();
  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || `Request failed: ${path}`);
  }
  return payload.data;
}

try {
  await waitForServer();

  const email = `smoke-${Date.now()}@example.com`;
  const auth = await request("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Smoke Test", email, password: "password123" }),
  });
  const headers = { Authorization: `Bearer ${auth.token}` };

  await request("/api/auth/me", { headers });

  const formData = new FormData();
  formData.append("resume", new Blob(["React, Node, APIs, testing"], { type: "text/plain" }), "resume.txt");
  formData.append("targetRole", "Frontend Engineer");
  formData.append("techStacks", "React, Node, Testing");
  formData.append("previousRoles", "Intern, Developer");
  formData.append("yearsOfExperience", "2");
  formData.append("seniorityLevel", "mid");
  await request("/api/resume/upload", { method: "POST", headers, body: formData });

  await request("/api/dashboard", { headers });
  await request("/api/prep/plan", { headers });
  await request("/api/resume/builder", { headers });
  await request("/api/jobs/roles", { headers });
  await request("/api/questions/top-companies", { headers });
  const interview = await request("/api/interview/start", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ roleTarget: "Frontend Engineer" }),
  });
  await request(`/api/interview/${interview.interviewId}/answer`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ answer: "I would clarify the requirement, design a small plan, test the core path, and iterate." }),
  });
  await request(`/api/interview/${interview.interviewId}/end`, { method: "POST", headers });
  await request(`/api/interview/${interview.interviewId}/report`, { headers });
  await request("/api/interview/reports", { headers });
  await request("/api/system/check", { headers });

  console.log("API smoke test passed.");
} finally {
  stopServer();
  await new Promise((resolve) => server.once("exit", resolve));
}
