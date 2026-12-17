interface AttemptWindow {
  count: number;
  resetAt: number;
}

const attempts = new Map<string, AttemptWindow>();

function pruneExpired(now: number) {
  attempts.forEach((value, key) => {
    if (value.resetAt <= now) attempts.delete(key);
  });
}

export function getAuthAttemptBlock(key: string, limit: number) {
  const now = Date.now();
  pruneExpired(now);
  const entry = attempts.get(key);
  if (!entry || entry.count < limit) {
    return { blocked: false, retryAfterSeconds: 0 };
  }
  return {
    blocked: true,
    retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

export function recordAuthAttempt(key: string, windowMs: number) {
  const now = Date.now();
  pruneExpired(now);
  const entry = attempts.get(key);
  if (!entry) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  entry.count += 1;
}

export function clearAuthAttempts(key: string) {
  attempts.delete(key);
}
