import crypto from "node:crypto";
import { config } from "../config.js";
import { fail } from "../http/respond.js";
import { loadDb } from "../storage/db.js";

export function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, originalHash] = stored.split(":");
  const candidateHash = hashPassword(password, salt).split(":")[1];
  return crypto.timingSafeEqual(Buffer.from(candidateHash, "hex"), Buffer.from(originalHash, "hex"));
}

export function signToken(userId) {
  const payload = {
    userId,
    exp: Date.now() + config.tokenTtlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", config.authSecret).update(encoded).digest("base64url");
  return `${encoded}.${signature}`;
}

function readToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}

export async function requireUser(req, res) {
  const token = readToken(req);
  if (!token) {
    fail(res, 401, "Please log in first.");
    return null;
  }

  const [encoded, signature] = token.split(".");
  const expected = crypto.createHmac("sha256", config.authSecret).update(encoded || "").digest("base64url");
  if (!encoded || !signature || signature !== expected) {
    fail(res, 401, "Your session is invalid. Please log in again.");
    return null;
  }

  const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  if (payload.exp < Date.now()) {
    fail(res, 401, "Your session expired. Please log in again.");
    return null;
  }

  const db = await loadDb();
  const user = db.users.find((item) => item.id === payload.userId);
  if (!user) {
    fail(res, 401, "User account was not found.");
    return null;
  }

  return { db, user };
}
