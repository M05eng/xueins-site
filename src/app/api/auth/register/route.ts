import { NextResponse } from "next/server";
import { registerUser } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/mail";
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
    const registration = registerUser(String(email || ""), String(password || ""));
    recordAuthAttempt(rateKey, REGISTER_WINDOW_MS);

    let emailSent = false;
    try {
      const delivery = await sendVerificationEmail(
        registration.email,
        registration.verificationToken
      );
      emailSent = delivery.delivered;
    } catch (error) {
      console.error(
        "[Auth] 注册验证邮件发送失败：",
        error instanceof Error ? error.message : error
      );
    }

    return NextResponse.json({
      ok: true,
      needsVerification: true,
      email: registration.email,
      emailSent,
      message: emailSent
        ? "验证邮件已发送，请查收后点击链接完成验证"
        : "账号已创建，但验证邮件发送失败，请稍后重新发送",
    });
  } catch (e: unknown) {
    recordAuthAttempt(rateKey, REGISTER_WINDOW_MS);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "注册失败" },
      { status: 400 }
    );
  }
}
