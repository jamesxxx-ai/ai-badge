import crypto from "crypto";

function getEncryptionKey(): Buffer {
  if (process.env.NODE_ENV === "production" && (!process.env.TOKEN_ENCRYPTION_KEY || process.env.TOKEN_ENCRYPTION_KEY.length < 32 || process.env.TOKEN_ENCRYPTION_KEY === "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef")) {
    throw new Error("TOKEN_ENCRYPTION_KEY must contain at least 32 random characters in production");
  }
  const raw =
    process.env.TOKEN_ENCRYPTION_KEY ||
    process.env.APP_SECRET ||
    "ai-badge-fallback-dev-key-32-bytes-minimum!!";
  // If 64-char hex, decode directly to 32 bytes; otherwise derive via SHA-256
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  return crypto.createHash("sha256").update(raw).digest();
}

function getSigningSecret(): string {
  if (process.env.NODE_ENV === "production" && (!process.env.APP_SECRET || process.env.APP_SECRET.length < 32 || process.env.APP_SECRET.includes("please-change"))) {
    throw new Error("APP_SECRET must be configured with at least 32 random characters in production");
  }
  return (
    process.env.APP_SECRET ||
    process.env.TOKEN_ENCRYPTION_KEY ||
    "ai-badge-fallback-signing-secret"
  );
}

/**
 * Encrypts sensitive OAuth access/refresh tokens at rest using AES-256-GCM.
 * Format: v1:<iv_base64url>:<authTag_base64url>:<ciphertext_base64url>
 */
export function encryptSecret(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return [
    "v1",
    iv.toString("base64url"),
    authTag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(":");
}

/**
 * Decrypts AES-256-GCM encrypted token string.
 */
export function decryptSecret(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Invalid encrypted token format");
  }
  const [, ivB64, tagB64, dataB64] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivB64, "base64url");
  const authTag = Buffer.from(tagB64, "base64url");
  const encrypted = Buffer.from(dataB64, "base64url");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

/**
 * Signs a JSON payload with HMAC-SHA256 (used for stateless serverless MCP session headers & OAuth state).
 */
export function signPayload<T extends object>(data: T): string {
  const encoded = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySignedPayload<T>(token: string): T | null {
  if (!token || token.split(".").length !== 2) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function generatePkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  return { codeVerifier, codeChallenge };
}
