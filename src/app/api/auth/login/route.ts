import { NextResponse } from "next/server";
import {
  authenticateUser,
  EmailNotVerifiedError,
  signSession,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
} from "@/lib/auth";
import { getClientIp } from "@/lib/quota";
import {
  clearAuthAttempts,
  getAuthAttemptBlock,
  recordAuthAttempt,
} from "@/lib/auth-rate-limit";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rateKey = `login:${ip}`;
  const block = getAuthAttemptBlock(rateKey, LOGIN_MAX_ATTEMPTS);
  if (block.blocked) {
    return NextResponse.json(
      {
        error: "登录尝试次数过多，请稍后再试",
        retryAfterSeconds: block.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  try {
    const { email, password } = await req.json();
    const user = authenticateUser(String(email || ""), String(password || ""));
    clearAuthAttempts(rateKey);
    const token = signSession(user);
    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    return res;
  } catch (e: unknown) {
    if (e instanceof EmailNotVerifiedError) {
      clearAuthAttempts(rateKey);
      return NextResponse.json(
        { error: e.message, code: e.code },
        { status: 403 }
      );
    }
    recordAuthAttempt(rateKey, LOGIN_WINDOW_MS);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "登录失败" },
      { status: 401 }
    );
  }
}
