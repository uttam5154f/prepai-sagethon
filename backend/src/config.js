import path from "node:path";
import { fileURLToPath } from "node:url";

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rootDir = path.resolve(backendDir, "..");

export const config = {
  port: Number(process.env.PORT || 5000),
  authSecret: process.env.AUTH_SECRET || "dev-preppilot-secret",
  tokenTtlMs: 1000 * 60 * 60 * 24 * 7,
  corsOrigin: process.env.CORS_ORIGIN || "*",
  rootDir,
  backendDir,
  dataDir: path.join(backendDir, "data"),
  uploadDir: path.join(backendDir, "data", "uploads"),
  dbPath: path.join(backendDir, "data", "db.json"),
  distDir: path.join(rootDir, "dist"),
};
