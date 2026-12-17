import { NextResponse } from "next/server";
import {
  registerUser,
  signSession,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
} from "@/lib/auth";
import { getClientIp } from "@/lib/quota";
import { getAuthAttemptBlock, recordAuthAttempt } from "@/lib/auth-rate-limit";

const REGISTER_WINDOW_MS = 60 * 60 * 1000;
const REGISTER_MAX_ATTEMPTS = 5;

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rateKey = `register:${ip}`;
  const block = getAuthAttemptBlock(rateKey, REGISTER_MAX_ATTEMPTS);
  if (block.blocked) {
    return NextResponse.json(
      {
        error: "注册尝试次数过多，请稍后再试",
        retryAfterSeconds: block.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  try {
    const { email, password } = await req.json();
    const user = registerUser(String(email || ""), String(password || ""));
    recordAuthAttempt(rateKey, REGISTER_WINDOW_MS);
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
    recordAuthAttempt(rateKey, REGISTER_WINDOW_MS);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "注册失败" },
      { status: 400 }
    );
  }
}
