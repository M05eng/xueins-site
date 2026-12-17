import { NextResponse } from "next/server";
import {
  signSession,
  verifyEmailToken,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { token } = await req.json();
    const user = verifyEmailToken(String(token || ""));
    if (!user) {
      return NextResponse.json(
        { error: "验证链接无效或已过期，请重新发送验证邮件" },
        { status: 400 }
      );
    }

    const sessionToken = signSession(user);
    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    res.headers.set("Cache-Control", "no-store");
    return res;
  } catch {
    return NextResponse.json(
      { error: "邮箱验证失败，请稍后重试" },
      { status: 500 }
    );
  }
}
