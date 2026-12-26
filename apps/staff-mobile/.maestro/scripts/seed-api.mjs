// What both apps' seed.mjs share: the API calls and the image uploads that
// Maestro's own runScript cannot send. Node, no dependencies. Reads API_URL
// and PASSWORD from the environment.
import { createHash, randomUUID } from "node:crypto";
import { deflateSync } from "node:zlib";

const api = `${(process.env.API_URL ?? "http://127.0.0.1:3100").replace(/\/$/, "")}/api/v1`;
const password = process.env.PASSWORD ?? "emma-local-2026";

export async function call(method, path, { token, body, headers = {}, raw } = {}) {
  const response = await fetch(`${api}${path}`, {
    method,
    headers: {
      ...(raw === undefined ? { "Content-Type": "application/json" } : {}),
      ...(token === undefined ? {} : { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${text}`);
  return text === "" ? null : JSON.parse(text);
}

export const login = async (email) =>
  (await call("POST", "/authentication-sessions", { body: { email, password } })).credential;

export const idempotent = () => ({ "Idempotency-Key": randomUUID() });

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes) {
  let c = 0xffffffff;
  for (const byte of bytes) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typed = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typed));
  return Buffer.concat([length, typed, crc]);
}

// A PNG of one flat grey: the worker only needs a real image of the size.
function plainPng(width, height, shade) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3, shade)]);
  const pixels = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Uploads a generated image and waits for the worker; returns its asset id. */
export async function uploadImage(token, purpose, { width, height, shade = 0xf2 }) {
  const bytes = plainPng(width, height, shade);
  const declared = await call("POST", "/uploads", {
    token,
    body: {
      purpose,
      mediaType: "image/png",
      byteSize: bytes.length,
      checksum: createHash("sha256").update(bytes).digest("base64"),
    },
  });
  await call("PUT", `/uploads/${declared.id}/object`, {
    token,
    raw: bytes,
    headers: { "Content-Type": "image/png" },
  });
  await call("POST", `/uploads/${declared.id}/finalize`, { token, headers: idempotent() });
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const status = await call("GET", `/uploads/${declared.id}`, { token });
    if (status.state === "ready") return declared.id;
    if (status.state === "failed") throw new Error(`${purpose} image rejected by the worker`);
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  throw new Error(`${purpose} image still processing after 60 s: is the worker running?`);
}
