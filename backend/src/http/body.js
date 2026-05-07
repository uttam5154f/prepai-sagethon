import path from "node:path";

export function readBody(req, limitBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limitBytes) {
        reject(new Error("Request is too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

export async function readJson(req) {
  const body = await readBody(req, 1024 * 1024);
  if (!body.length) return {};
  return JSON.parse(body.toString("utf8"));
}

export function parseMultipart(buffer, contentType) {
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!boundaryMatch) return { fields: {}, files: {} };

  const boundary = `--${boundaryMatch[1] || boundaryMatch[2]}`;
  const parts = buffer.toString("latin1").split(boundary).slice(1, -1);
  const fields = {};
  const files = {};

  for (const part of parts) {
    const cleanPart = part.replace(/^\r\n/, "").replace(/\r\n$/, "");
    const [rawHeaders, ...bodyParts] = cleanPart.split("\r\n\r\n");
    const body = bodyParts.join("\r\n\r\n");
    const disposition = rawHeaders.match(/content-disposition: form-data;\s*name="([^"]+)"(?:;\s*filename="([^"]*)")?/i);
    if (!disposition) continue;

    const [, name, filename] = disposition;
    const content = Buffer.from(body.replace(/\r\n$/, ""), "latin1");
    if (filename) {
      files[name] = {
        filename: path.basename(filename),
        content,
        mimeType: rawHeaders.match(/content-type:\s*([^\r\n]+)/i)?.[1] || "application/octet-stream",
      };
    } else {
      fields[name] = content.toString("utf8").trim();
    }
  }

  return { fields, files };
}
