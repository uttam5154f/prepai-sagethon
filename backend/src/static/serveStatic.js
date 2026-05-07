import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { sendJson } from "../http/respond.js";

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

export async function serveStatic(req, res, url) {
  const requestedPath = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
  const filePath = path.normalize(path.join(config.distDir, requestedPath));

  if (!filePath.startsWith(config.distDir)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const file = await fs.readFile(filePath);
    res.writeHead(200, { "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream" });
    res.end(file);
  } catch {
    try {
      const fallback = await fs.readFile(path.join(config.distDir, "index.html"));
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(fallback);
    } catch {
      sendJson(res, 200, {
        success: true,
        data: {
          message: "PrepPilot backend is running. Build the frontend with npm run build, or use npm run dev:all for development.",
        },
      });
    }
  }
}
