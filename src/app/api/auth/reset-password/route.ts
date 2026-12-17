import { NextResponse } from "next/server";
import {
  signSession,
  resetPasswordWithToken,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
} from "@/lib/auth";

export async function POST(req: Request) {
  let token = "";
  let password = "";
  try {
    const body = await req.json();
    token = String(body?.token || "");
    password = String(body?.password || "");
  } catch {
    return NextResponse.json({ error: "请求格式不正确" }, { status: 400 });
  }

  try {
    const user = resetPasswordWithToken(token, password);
    if (!user) {
      return NextResponse.json(
        { error: "重置链接无效或已过期，请重新申请" },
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
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "密码重置失败" },
      { status: 400 }
    );
  }
}
