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
  /** Missing means a legacy account and is treated as verified. */
  emailVerified?: boolean;
  sessionVersion?: number;
  emailVerificationTokenHash?: string;
  emailVerificationExpiresAt?: string;
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: string;
}

export interface PublicUser {
  id: string;
  email: string;
  emailVerified: boolean;
}

export interface RegisterResult extends PublicUser {
  verificationToken: string;
}

export class EmailNotVerifiedError extends Error {
  readonly code = "EMAIL_NOT_VERIFIED";

  constructor() {
    super("该邮箱尚未验证，请先点击验证邮件中的链接");
    this.name = "EmailNotVerifiedError";
  }
}

const DATA_DIR = path.join(process.cwd(), "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
export const SESSION_COOKIE = "xueins_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
export const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

interface SessionPayload {
  id: string;
  email: string;
  iat: number;
  exp: number;
  sv?: number;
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

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function generateToken() {
  return crypto.randomBytes(32).toString("base64url");
}

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified !== false,
  };
}

export function normalizeEmail(raw: string) {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function signSession(payload: { id: string; email: string }): string {
  const user = ensureStore().find((item) => item.id === payload.id);
  const now = Math.floor(Date.now() / 1000);
  const session: SessionPayload = {
    id: payload.id,
    email: payload.email,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
    sv: user?.sessionVersion ?? 0,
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
    const user = ensureStore().find((item) => item.id === payload.id);
    if (!user) return null;
    if ((payload.sv ?? 0) !== (user.sessionVersion ?? 0)) return null;
    return { id: user.id, email: user.email };
  } catch {
    return null;
  }
}

export function getCurrentUser(): { id: string; email: string } | null {
  const token = cookies().get(SESSION_COOKIE)?.value;
  return verifySession(token);
}

function setVerificationToken(user: UserRecord) {
  const token = generateToken();
  user.emailVerificationTokenHash = hashToken(token);
  user.emailVerificationExpiresAt = new Date(
    Date.now() + EMAIL_VERIFICATION_TTL_MS
  ).toISOString();
  return token;
}

export function registerUser(email: string, password: string): RegisterResult {
  const cleanEmail = normalizeEmail(email);
  if (!isValidEmail(cleanEmail)) {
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
    emailVerified: false,
    sessionVersion: 0,
  };
  const verificationToken = setVerificationToken(user);
  users.push(user);
  saveUsers(users);
  return { ...toPublicUser(user), verificationToken };
}

export function authenticateUser(email: string, password: string): PublicUser {
  const cleanEmail = normalizeEmail(email);
  const users = ensureStore();
  const user = users.find((u) => u.email === cleanEmail);
  if (!user) throw new Error("账号或密码错误");
  const hash = hashPassword(password, user.salt);
  if (!safeCompare(hash, user.passwordHash)) throw new Error("账号或密码错误");
  if (user.emailVerified === false) throw new EmailNotVerifiedError();
  return toPublicUser(user);
}

export function issueEmailVerificationToken(email: string): string | null {
  const cleanEmail = normalizeEmail(email);
  const users = ensureStore();
  const user = users.find((u) => u.email === cleanEmail);
  if (!user || user.emailVerified !== false) return null;
  const token = setVerificationToken(user);
  saveUsers(users);
  return token;
}

export function verifyEmailToken(token: string): PublicUser | null {
  const cleanToken = token.trim();
  if (!cleanToken) return null;
  const tokenHash = hashToken(cleanToken);
  const users = ensureStore();
  const user = users.find(
    (item) =>
      item.emailVerificationTokenHash &&
      safeCompare(item.emailVerificationTokenHash, tokenHash)
  );
  if (!user) return null;
  const expiresAt = Date.parse(user.emailVerificationExpiresAt || "");
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;

  user.emailVerified = true;
  delete user.emailVerificationTokenHash;
  delete user.emailVerificationExpiresAt;
  saveUsers(users);
  return toPublicUser(user);
}

export function createPasswordResetToken(email: string): string | null {
  const cleanEmail = normalizeEmail(email);
  const users = ensureStore();
  const user = users.find((u) => u.email === cleanEmail);
  if (!user) return null;
  const token = generateToken();
  user.passwordResetTokenHash = hashToken(token);
  user.passwordResetExpiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS).toISOString();
  saveUsers(users);
  return token;
}

export function resetPasswordWithToken(token: string, password: string): PublicUser | null {
  if (password.length < 6) {
    throw new Error("密码长度至少为 6 位");
  }
  const cleanToken = token.trim();
  if (!cleanToken) return null;
  const tokenHash = hashToken(cleanToken);
  const users = ensureStore();
  const user = users.find(
    (item) =>
      item.passwordResetTokenHash &&
      safeCompare(item.passwordResetTokenHash, tokenHash)
  );
  if (!user) return null;
  const expiresAt = Date.parse(user.passwordResetExpiresAt || "");
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;

  const salt = crypto.randomBytes(16).toString("hex");
  user.passwordHash = hashPassword(password, salt);
  user.salt = salt;
  user.emailVerified = true;
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  delete user.emailVerificationTokenHash;
  delete user.emailVerificationExpiresAt;
  delete user.passwordResetTokenHash;
  delete user.passwordResetExpiresAt;
  saveUsers(users);
  return toPublicUser(user);
}
