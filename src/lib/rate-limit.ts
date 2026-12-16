interface AttemptWindow {
  failures: number;
  resetAt: number;
}

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;
const attempts = new Map<string, AttemptWindow>();

function pruneExpired(now: number) {
  attempts.forEach((value, key) => {
    if (value.resetAt <= now) attempts.delete(key);
  });
}

export function getLoginBlock(ip: string) {
  const now = Date.now();
  pruneExpired(now);
  const entry = attempts.get(ip);
  if (!entry || entry.failures < MAX_FAILURES) {
    return { blocked: false, retryAfterSeconds: 0 };
  }
  return {
    blocked: true,
    retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

export function recordLoginFailure(ip: string) {
  const now = Date.now();
  pruneExpired(now);
  const entry = attempts.get(ip);
  if (!entry) {
    attempts.set(ip, { failures: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.failures += 1;
}

export function clearLoginFailures(ip: string) {
  attempts.delete(ip);
}
