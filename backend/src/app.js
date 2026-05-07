import http from "node:http";
import { handleApi } from "./routes/api.js";
import { serveStatic } from "./static/serveStatic.js";
import { jsonHeaders, ok, fail } from "./http/respond.js";

export function createApp() {
  return http.createServer(async (req, res) => {
    try {
      if (req.method === "OPTIONS") {
        res.writeHead(204, jsonHeaders);
        res.end();
        return;
      }

      const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      if (url.pathname === "/api/health") return ok(res, { status: "ok", uptime: process.uptime() });
      if (url.pathname.startsWith("/api/")) return await handleApi(req, res, url);
      return await serveStatic(req, res, url);
    } catch (error) {
      console.error(error);
      return fail(res, 500, error.message || "Something went wrong.");
    }
  });
}
