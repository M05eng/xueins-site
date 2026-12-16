import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "xueins_admin";
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60;

function requireEnv(name: "AUTH_SECRET" | "ADMIN_PASSWORD") {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

export function timingSafeStringEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    crypto.timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function getAdminSessionKey() {
  return crypto
    .createHash("sha256")
    .update(`${requireEnv("AUTH_SECRET")}:admin:${requireEnv("ADMIN_PASSWORD")}`)
    .digest();
}

export function verifyAdminPassword(input: unknown) {
  if (typeof input !== "string") return false;
  return timingSafeStringEqual(input, requireEnv("ADMIN_PASSWORD"));
}

export function signAdminSession() {
  const payload = Buffer.from(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_TTL_SECONDS,
    })
  ).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getAdminSessionKey())
    .update(`admin:${payload}`)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyAdminSession(token?: string | null) {
  if (!token || !token.includes(".")) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  try {
    const expected = crypto
      .createHmac("sha256", getAdminSessionKey())
      .update(`admin:${payload}`)
      .digest("base64url");
    if (!timingSafeStringEqual(signature, expected)) return false;
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { exp?: unknown };
    return (
      typeof data.exp === "number" &&
      data.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

export function isAdminAuthenticated() {
  try {
    return verifyAdminSession(cookies().get(ADMIN_SESSION_COOKIE)?.value);
  } catch {
    return false;
  }
}
