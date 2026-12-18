import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { fetchAndPublishHotInsNews } from "@/lib/news-fetcher";
import {
  isAdminAuthenticated,
  timingSafeStringEqual,
} from "@/lib/admin-auth";
import {
  DEFAULT_COVER_STYLE_ID,
  isCoverStyleId,
} from "@/lib/cover-styles";

export async function POST(req: Request) {
  try {
    const cronHeader = req.headers.get("x-cron-secret");
    const expectedCron = process.env.CRON_SECRET?.trim();
    const cronAuthorized = Boolean(
      cronHeader && expectedCron && timingSafeStringEqual(cronHeader, expectedCron)
    );

    if (!cronAuthorized && !isAdminAuthenticated()) {
      return NextResponse.json({ error: "请先登录后台" }, { status: 401 });
    }

    if (!process.env.LLM_API_KEY?.trim()) {
      return NextResponse.json(
        {
          error:
            "LLM_API_KEY 未配置，已取消自动抓取，避免把演示草稿发布到线上。",
        },
        { status: 400 }
      );
    }

    let body: {
      maxCount?: number;
      withImage?: boolean;
      styleId?: unknown;
      customStyle?: unknown;
    } = {};
    try {
      body = await req.json();
    } catch {
      // Allow empty body for cron calls
    }

    const requestedStyle = body.styleId;
    if (requestedStyle !== undefined && !isCoverStyleId(requestedStyle)) {
      return NextResponse.json({ error: "无效的封面风格" }, { status: 400 });
    }
    const styleId = isCoverStyleId(requestedStyle)
      ? requestedStyle
      : DEFAULT_COVER_STYLE_ID;
    const customStyle =
      typeof body.customStyle === "string" ? body.customStyle.trim() : "";
    if (body.withImage && styleId === "custom" && !customStyle) {
      return NextResponse.json(
        { error: "请先填写自定义封面风格描述" },
        { status: 400 }
      );
    }

    const result = await fetchAndPublishHotInsNews({
      maxCount: body.maxCount ?? 2,
      withImage: body.withImage ?? false,
      styleId,
      customCoverStyle: customStyle,
    });

    revalidatePath("/");
    revalidatePath("/news");

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "自动抓取失败" },
      { status: 500 }
    );
  }
}
