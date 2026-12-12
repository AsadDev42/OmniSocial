// Small authenticated-encryption helper for secrets the owner types into the
// dashboard (a store API key) and that must survive a restart in the database.
// AES-256-GCM; the key is derived from the server's JWT_SECRET, so a copy of
// the database alone does not reveal them. Rotating JWT_SECRET makes stored
// values unreadable, and callers treat that as "ask the owner again".

import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";

const VERSION = "v1";
const SALT = "wat-secret-box-v1";

function deriveKey(secret: string): Buffer {
  return scryptSync(secret, SALT, 32);
}

export function encryptSecret(plain: string, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", deriveKey(secret), iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${VERSION}:${Buffer.concat([iv, tag, body]).toString("base64")}`;
}

/** Throws when the value is malformed or was encrypted with a different secret. */
export function decryptSecret(encoded: string, secret: string): string {
  const [version, payload] = encoded.split(":");
  if (version !== VERSION || !payload) throw new Error("unsupported secret format");
  const raw = Buffer.from(payload, "base64");
  const iv = raw.subarray(0, 12);
  const tag = raw.subarray(12, 28);
  const body = raw.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", deriveKey(secret), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
}
