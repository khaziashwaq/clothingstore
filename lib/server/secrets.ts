import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Encrypts store secrets (payment keys, webhook secrets) before they are stored,
 * with AES-256-GCM under PAYMENT_SECRETS_KEY (32 random bytes, base64). The
 * output is "v1.<iv>.<tag>.<ciphertext>" in base64url.
 */
const VERSION = "v1";

function key(raw = process.env.PAYMENT_SECRETS_KEY): Buffer {
  const bytes = Buffer.from(raw ?? "", "base64");
  if (bytes.length !== 32) throw new Error("PAYMENT_SECRETS_KEY must be 32 bytes, base64 encoded (openssl rand -base64 32).");
  return bytes;
}

export function encryptSecret(plain: string, rawKey?: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(rawKey), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [VERSION, iv, cipher.getAuthTag(), data].map((part) => (typeof part === "string" ? part : part.toString("base64url"))).join(".");
}

export function decryptSecret(sealed: string, rawKey?: string): string {
  const [version, iv, tag, data] = sealed.split(".");
  if (version !== VERSION || !iv || !tag || !data) throw new Error("Unrecognised secret format.");
  const decipher = createDecipheriv("aes-256-gcm", key(rawKey), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}
