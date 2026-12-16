import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  isAdminAuthenticated,
  signAdminSession,
  verifyAdminPassword,
} from "@/lib/admin-auth";
import { getClientIp } from "@/lib/quota";
import {
  clearLoginFailures,
  getLoginBlock,
  recordLoginFailure,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function noStoreJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function secureCookies() {
  return process.env.NODE_ENV === "production";
}

export async function GET() {
  return noStoreJson({ authenticated: isAdminAuthenticated() });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const block = getLoginBlock(ip);
  if (block.blocked) {
    return noStoreJson(
      {
        error: "登录尝试次数过多，请稍后再试",
        retryAfterSeconds: block.retryAfterSeconds,
      },
      429
    );
  }

  try {
    const body = await req.json().catch(() => null);
    if (!verifyAdminPassword(body?.password)) {
      recordLoginFailure(ip);
      const afterFailure = getLoginBlock(ip);
      if (afterFailure.blocked) {
        return noStoreJson(
          {
            error: "登录尝试次数过多，请稍后再试",
            retryAfterSeconds: afterFailure.retryAfterSeconds,
          },
          429
        );
      }
      return noStoreJson({ error: "管理密码错误" }, 401);
    }

    clearLoginFailures(ip);
    const res = noStoreJson({ ok: true });
    res.cookies.set(ADMIN_SESSION_COOKIE, signAdminSession(), {
      httpOnly: true,
      sameSite: "strict",
      secure: secureCookies(),
      path: "/",
      maxAge: ADMIN_SESSION_TTL_SECONDS,
    });
    return res;
  } catch {
    return noStoreJson({ error: "后台登录失败，请检查服务端配置" }, 500);
  }
}

export async function DELETE() {
  const res = noStoreJson({ ok: true });
  res.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: secureCookies(),
    path: "/",
    maxAge: 0,
  });
  return res;
}
