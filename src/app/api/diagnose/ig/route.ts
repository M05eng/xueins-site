import { NextResponse } from "next/server";
import { diagnoseIgAccount } from "@/lib/ai";
import { getCurrentUser } from "@/lib/auth";
import {
  consumeIpQuota,
  consumeUserQuota,
  getClientIp,
  getIpQuotaStatus,
  getUserQuotaStatus,
} from "@/lib/quota";
import { InstagramDataError } from "@/lib/instagram";
import { createIgChatSession } from "@/lib/ig-chat";

export async function POST(req: Request) {
  try {
    const user = getCurrentUser();
    const clientIp = getClientIp(req);
    const status = user
      ? getUserQuotaStatus(user.id)
      : getIpQuotaStatus(clientIp);

    if (status.remaining <= 0) {
      if (user) {
        return NextResponse.json(
          {
            code: "USER_QUOTA_EXCEEDED",
            error: `该账号今日 ${status.limit} 次检测额度已用完，请明天再试。`,
            quota: status,
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          code: "QUOTA_EXCEEDED",
          error: `当前 IP 今日 ${status.limit} 次免费检测额度已用完，请免费登录/注册后继续检测。`,
          quota: status,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    if (!body?.handle || typeof body.handle !== "string") {
      return NextResponse.json({ error: "请输入 Instagram 账号句柄（如 @yourbrand）" }, { status: 400 });
    }

    const result = await diagnoseIgAccount({
      handle: body.handle,
      avgViews: body.avgViews,
      niche: body.niche,
      painPoint: body.painPoint,
    });
    const chatSession = createIgChatSession(result.handle);
    const updatedQuota = user
      ? consumeUserQuota(user.id)
      : consumeIpQuota(clientIp);
    return NextResponse.json({
      ...result,
      chat: {
        sessionId: chatSession.id,
        remainingFollowUps: chatSession.remaining,
      },
      quota: updatedQuota,
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "诊断失败";
    return NextResponse.json(
      { error: msg },
      { status: e instanceof InstagramDataError ? e.status : 500 }
    );
  }
}
