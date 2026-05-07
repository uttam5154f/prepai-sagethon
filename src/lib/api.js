const API_BASE_URL = import.meta.env.VITE_API_URL || "";

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function parseResponse(response) {
  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || payload.error || "Request failed.");
  }

  return payload;
}

async function request(path, { token, headers, ...options } = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...authHeaders(token),
      ...headers,
    },
  });

  return parseResponse(response);
}

export const api = {
  login(credentials) {
    return request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
  },

  signup(credentials) {
    return request("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
  },

  me(token) {
    return request("/api/auth/me", { token });
  },

  dashboard(token) {
    return request("/api/dashboard", { token });
  },

  uploadResume(token, formData) {
    return request("/api/resume/upload", {
      token,
      method: "POST",
      body: formData,
    });
  },

  prepPlan(token) {
    return request("/api/prep/plan", { token });
  },

  resumeBuilder(token) {
    return request("/api/resume/builder", { token });
  },

  jobRoles(token) {
    return request("/api/jobs/roles", { token });
  },

  topCompanyQuestions(token) {
    return request("/api/questions/top-companies", { token });
  },

  startInterview(token, roleTarget) {
    return request("/api/interview/start", {
      token,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleTarget }),
    });
  },

  answerInterview(token, interviewId, answer) {
    return request(`/api/interview/${interviewId}/answer`, {
      token,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer }),
    });
  },

  endInterview(token, interviewId) {
    return request(`/api/interview/${interviewId}/end`, {
      token,
      method: "POST",
    });
  },

  interviewReport(token, interviewId) {
    return request(`/api/interview/${interviewId}/report`, { token });
  },

  interviewReports(token) {
    return request("/api/interview/reports", { token });
  },

  systemCheck(token) {
    return request("/api/system/check", { token });
  },
};
