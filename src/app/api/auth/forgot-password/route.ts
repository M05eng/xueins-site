import { NextResponse } from "next/server";
import {
  createPasswordResetToken,
  isValidEmail,
  normalizeEmail,
} from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/mail";
import { getClientIp } from "@/lib/quota";
import { getAuthAttemptBlock, recordAuthAttempt } from "@/lib/auth-rate-limit";

const FORGOT_WINDOW_MS = 60 * 60 * 1000;
const FORGOT_MAX_ATTEMPTS = 5;

export async function POST(req: Request) {
  const ip = getClientIp(req);
  let email = "";
  try {
    const body = await req.json();
    email = normalizeEmail(String(body?.email || ""));
  } catch {
    return NextResponse.json({ error: "请输入有效的邮箱地址" }, { status: 400 });
  }

  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "请输入有效的邮箱地址" }, { status: 400 });
  }

  const rateKeys = [
    `forgot-password:ip:${ip}`,
    `forgot-password:email:${email}`,
  ];
  const blocked = rateKeys
    .map((key) => getAuthAttemptBlock(key, FORGOT_MAX_ATTEMPTS))
    .find((result) => result.blocked);
  if (blocked) {
    return NextResponse.json(
      {
        error: "重置密码请求过于频繁，请稍后再试",
        retryAfterSeconds: blocked.retryAfterSeconds,
      },
      { status: 429 }
    );
  }
  rateKeys.forEach((key) => recordAuthAttempt(key, FORGOT_WINDOW_MS));

  try {
    const token = createPasswordResetToken(email);
    if (token) {
      try {
        await sendPasswordResetEmail(email, token);
      } catch (error) {
        console.error(
          "[Auth] 重置密码邮件发送失败：",
          error instanceof Error ? error.message : error
        );
      }
    }
  } catch (error) {
    console.error(
      "[Auth] 生成重置密码邮件失败：",
      error instanceof Error ? error.message : error
    );
  }

  return NextResponse.json({
    ok: true,
    message: "如果该邮箱已注册，我们已发送重置密码邮件，请查收。",
  });
}
