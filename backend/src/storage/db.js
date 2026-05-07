import fs from "node:fs/promises";
import { config } from "../config.js";

export async function ensureStorage() {
  await fs.mkdir(config.uploadDir, { recursive: true });
  try {
    await fs.access(config.dbPath);
  } catch {
    await saveDb({ users: [], profiles: [], interviews: [] });
  }
}

export async function loadDb() {
  await ensureStorage();
  return JSON.parse(await fs.readFile(config.dbPath, "utf8"));
}

export async function saveDb(db) {
  await fs.mkdir(config.dataDir, { recursive: true });
  await fs.writeFile(config.dbPath, JSON.stringify(db, null, 2));
}
