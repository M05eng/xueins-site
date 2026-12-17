import fs from "fs";
import path from "path";

export const DAILY_GUEST_LIMIT = 5;
export const DAILY_USER_LIMIT = (() => {
  const value = Number(process.env.USER_DAILY_LIMIT);
  return Number.isInteger(value) && value > 0 ? value : 10;
})();

const DATA_DIR = path.join(process.cwd(), "data");
const QUOTA_FILE = path.join(DATA_DIR, "quota.json");
const USER_QUOTA_FILE = path.join(DATA_DIR, "user-quota.json");

function loadQuotaMap(file: string): Record<string, number> {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, "utf-8")) as Record<string, number>;
  } catch {
    return {};
  }
}

function saveQuotaMap(file: string, map: Record<string, number>) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(map, null, 2), "utf-8");
}

export function getClientIp(req: Request): string {
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const forwarded = xff
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (forwarded.length > 0) return forwarded[forwarded.length - 1];
  }
  return "127.0.0.1";
}

function getTodayKey(id: string): string {
  const today = new Date().toISOString().slice(0, 10);
  return `${id}_${today}`;
}

export function getIpQuotaStatus(ip: string) {
  const map = loadQuotaMap(QUOTA_FILE);
  const used = map[getTodayKey(ip)] || 0;
  return {
    scope: "ip" as const,
    limit: DAILY_GUEST_LIMIT,
    used,
    remaining: Math.max(0, DAILY_GUEST_LIMIT - used),
  };
}

export function consumeIpQuota(ip: string) {
  const map = loadQuotaMap(QUOTA_FILE);
  const key = getTodayKey(ip);
  const used = (map[key] || 0) + 1;
  map[key] = used;
  saveQuotaMap(QUOTA_FILE, map);
  return {
    scope: "ip" as const,
    limit: DAILY_GUEST_LIMIT,
    used,
    remaining: Math.max(0, DAILY_GUEST_LIMIT - used),
  };
}

export function getUserQuotaStatus(userId: string) {
  const map = loadQuotaMap(USER_QUOTA_FILE);
  const used = map[getTodayKey(userId)] || 0;
  return {
    scope: "user" as const,
    limit: DAILY_USER_LIMIT,
    used,
    remaining: Math.max(0, DAILY_USER_LIMIT - used),
  };
}

export function consumeUserQuota(userId: string) {
  const map = loadQuotaMap(USER_QUOTA_FILE);
  const key = getTodayKey(userId);
  const used = (map[key] || 0) + 1;
  map[key] = used;
  saveQuotaMap(USER_QUOTA_FILE, map);
  return {
    scope: "user" as const,
    limit: DAILY_USER_LIMIT,
    used,
    remaining: Math.max(0, DAILY_USER_LIMIT - used),
  };
}
