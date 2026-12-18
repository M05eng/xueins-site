import crypto from "crypto";
import fs from "fs";
import path from "path";

export const IG_CHAT_FOLLOW_UP_LIMIT = 3;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const DATA_DIR = path.join(process.cwd(), "data");
const SESSION_FILE = path.join(DATA_DIR, "ig-chat-sessions.json");

export interface IgChatSession {
  id: string;
  handle: string;
  remaining: number;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
}

type SessionMap = Record<string, IgChatSession>;

export function normalizeIgHandle(value: string) {
  return value.trim().replace(/^@/, "").toLowerCase();
}

function loadSessions(): SessionMap {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(SESSION_FILE)) return {};
  try {
    const parsed = JSON.parse(fs.readFileSync(SESSION_FILE, "utf-8")) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const now = Date.now();
    const sessions: SessionMap = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== "object" || Array.isArray(value)) continue;
      const session = value as Partial<IgChatSession>;
      if (
        typeof session.handle !== "string" ||
        typeof session.remaining !== "number" ||
        typeof session.expiresAt !== "string" ||
        !Number.isFinite(session.remaining) ||
        Date.parse(session.expiresAt) <= now
      ) {
        continue;
      }
      sessions[id] = {
        id,
        handle: session.handle,
        remaining: Math.max(0, Math.min(IG_CHAT_FOLLOW_UP_LIMIT, Math.floor(session.remaining))),
        createdAt: typeof session.createdAt === "string" ? session.createdAt : new Date().toISOString(),
        updatedAt: typeof session.updatedAt === "string" ? session.updatedAt : new Date().toISOString(),
        expiresAt: session.expiresAt,
      };
    }
    return sessions;
  } catch {
    return {};
  }
}

function saveSessions(sessions: SessionMap) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempFile = `${SESSION_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(sessions, null, 2), "utf-8");
  fs.renameSync(tempFile, SESSION_FILE);
}

export function createIgChatSession(handle: string): IgChatSession {
  const sessions = loadSessions();
  const now = Date.now();
  const id = crypto.randomBytes(24).toString("base64url");
  const session: IgChatSession = {
    id,
    handle: `@${normalizeIgHandle(handle)}`,
    remaining: IG_CHAT_FOLLOW_UP_LIMIT,
    createdAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
  };
  sessions[id] = session;
  saveSessions(sessions);
  return session;
}

export function getIgChatSession(id: string): IgChatSession | null {
  if (!id) return null;
  return loadSessions()[id] || null;
}

export type ClaimIgChatTurnResult =
  | { ok: true; remaining: number }
  | { ok: false; reason: "missing" | "exhausted" };

export function claimIgChatTurn(id: string): ClaimIgChatTurnResult {
  const sessions = loadSessions();
  const session = sessions[id];
  if (!session) return { ok: false, reason: "missing" };
  if (session.remaining <= 0) return { ok: false, reason: "exhausted" };

  session.remaining -= 1;
  session.updatedAt = new Date().toISOString();
  saveSessions(sessions);
  return { ok: true, remaining: session.remaining };
}

export function releaseIgChatTurn(id: string) {
  const sessions = loadSessions();
  const session = sessions[id];
  if (!session) return;
  if (session.remaining >= IG_CHAT_FOLLOW_UP_LIMIT) return;
  session.remaining += 1;
  session.updatedAt = new Date().toISOString();
  saveSessions(sessions);
}
