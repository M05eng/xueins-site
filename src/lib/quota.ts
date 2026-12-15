import fs from "fs";
import path from "path";

export const DAILY_GUEST_LIMIT = 5;

const DATA_DIR = path.join(process.cwd(), "data");
const QUOTA_FILE = path.join(DATA_DIR, "quota.json");

function loadQuotaMap(): Record<string, number> {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(QUOTA_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(QUOTA_FILE, "utf-8")) as Record<string, number>;
  } catch {
    return {};
  }
}

function saveQuotaMap(map: Record<string, number>) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(QUOTA_FILE, JSON.stringify(map, null, 2), "utf-8");
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "127.0.0.1";
}

function getTodayKey(ip: string): string {
  const today = new Date().toISOString().slice(0, 10);
  return `${ip}_${today}`;
}

export function getIpQuotaStatus(ip: string) {
  const map = loadQuotaMap();
  const used = map[getTodayKey(ip)] || 0;
  return {
    limit: DAILY_GUEST_LIMIT,
    used,
    remaining: Math.max(0, DAILY_GUEST_LIMIT - used),
  };
}

export function consumeIpQuota(ip: string) {
  const map = loadQuotaMap();
  const key = getTodayKey(ip);
  const used = (map[key] || 0) + 1;
  map[key] = used;
  saveQuotaMap(map);
  return {
    limit: DAILY_GUEST_LIMIT,
    used,
    remaining: Math.max(0, DAILY_GUEST_LIMIT - used),
  };
}
