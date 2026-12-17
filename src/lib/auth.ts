import crypto from "crypto";
import fs from "fs";
import path from "path";
import { cookies } from "next/headers";

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
export const SESSION_COOKIE = "xueins_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

interface SessionPayload {
  id: string;
  email: string;
  iat: number;
  exp: number;
}

function ensureStore(): UserRecord[] {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, "[]", "utf-8");
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, "utf-8")) as UserRecord[];
  } catch {
    return [];
  }
}

function saveUsers(users: UserRecord[]) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
}

function getSecret() {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret) throw new Error("AUTH_SECRET is not configured");
  return secret;
}

function hashPassword(password: string, salt: string) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function safeCompare(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    crypto.timingSafeEqual(leftBuffer, rightBuffer)
  );
}

export function signSession(payload: { id: string; email: string }): string {
  const now = Math.floor(Date.now() / 1000);
  const session: SessionPayload = {
    ...payload,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const data = Buffer.from(JSON.stringify(session)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifySession(token?: string): { id: string; email: string } | null {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  try {
    const expected = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
    if (!safeCompare(sig, expected)) return null;
    const payload = JSON.parse(
      Buffer.from(data, "base64url").toString("utf-8")
    ) as Partial<SessionPayload>;
    if (
      typeof payload.id !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.exp !== "number" ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return { id: payload.id, email: payload.email };
  } catch {
    return null;
  }
}

export function getCurrentUser(): { id: string; email: string } | null {
  const token = cookies().get(SESSION_COOKIE)?.value;
  return verifySession(token);
}

export function registerUser(email: string, password: string) {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error("请输入有效的邮箱地址");
  }
  if (password.length < 6) {
    throw new Error("密码长度至少为 6 位");
  }
  const users = ensureStore();
  if (users.some((u) => u.email === cleanEmail)) {
    throw new Error("该邮箱已注册，请直接登录");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const user: UserRecord = {
    id: crypto.randomUUID(),
    email: cleanEmail,
    passwordHash: hashPassword(password, salt),
    salt,
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  saveUsers(users);
  return { id: user.id, email: user.email };
}

export function authenticateUser(email: string, password: string) {
  const cleanEmail = email.trim().toLowerCase();
  const users = ensureStore();
  const user = users.find((u) => u.email === cleanEmail);
  if (!user) throw new Error("账号或密码错误");
  const hash = hashPassword(password, user.salt);
  if (!safeCompare(hash, user.passwordHash)) throw new Error("账号或密码错误");
  return { id: user.id, email: user.email };
}
