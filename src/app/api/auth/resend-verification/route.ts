import { NextResponse } from "next/server";
import {
  isValidEmail,
  normalizeEmail,
  issueEmailVerificationToken,
} from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/mail";
import { getClientIp } from "@/lib/quota";
import { getAuthAttemptBlock, recordAuthAttempt } from "@/lib/auth-rate-limit";

const RESEND_WINDOW_MS = 60 * 60 * 1000;
const RESEND_MAX_ATTEMPTS = 5;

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
    `resend-verify:ip:${ip}`,
    `resend-verify:email:${email}`,
  ];
  const blocked = rateKeys
    .map((key) => getAuthAttemptBlock(key, RESEND_MAX_ATTEMPTS))
    .find((result) => result.blocked);
  if (blocked) {
    return NextResponse.json(
      {
        error: "验证邮件发送过于频繁，请稍后再试",
        retryAfterSeconds: blocked.retryAfterSeconds,
      },
      { status: 429 }
    );
  }
  rateKeys.forEach((key) => recordAuthAttempt(key, RESEND_WINDOW_MS));

  try {
    const token = issueEmailVerificationToken(email);
    if (token) {
      try {
        await sendVerificationEmail(email, token);
      } catch (error) {
        console.error(
          "[Auth] 重新发送验证邮件失败：",
          error instanceof Error ? error.message : error
        );
      }
    }
  } catch (error) {
    console.error(
      "[Auth] 生成验证邮件失败：",
      error instanceof Error ? error.message : error
    );
  }

  return NextResponse.json({
    ok: true,
    message: "如果该邮箱存在且尚未验证，验证邮件已发送，请查收。",
  });
}
