import { config } from "../config.js";

export const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": config.corsOrigin,
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

export function sendJson(res, status, payload) {
  res.writeHead(status, jsonHeaders);
  res.end(JSON.stringify(payload));
}

export function ok(res, data, status = 200) {
  sendJson(res, status, { success: true, data });
}

export function fail(res, status, message) {
  sendJson(res, status, { success: false, message });
}
