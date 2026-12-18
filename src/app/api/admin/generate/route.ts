import { NextResponse } from "next/server";
import {
  fetchUrlText,
  rewriteForSeoGeo,
  generateCoverHeadline,
  generateCoverImageDetailed,
} from "@/lib/ai";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  DEFAULT_COVER_STYLE_ID,
  buildCoverPrompt,
  getCoverAspect,
  getCoverStylePreset,
  getCoverStyleSize,
  isCoverStyleId,
} from "@/lib/cover-styles";

export async function POST(req: Request) {
  try {
    if (!isAdminAuthenticated()) {
      return NextResponse.json({ error: "请先登录后台" }, { status: 401 });
    }

    if (!process.env.LLM_API_KEY?.trim()) {
      return NextResponse.json(
        { error: "LLM_API_KEY 未配置，无法生成 AI 草稿；请使用 .md 导入或先配置 Key。" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { sourceUrl, rawText, targetType, withImage } = body;
    const requestedStyle = body?.styleId;
    if (requestedStyle !== undefined && !isCoverStyleId(requestedStyle)) {
      return NextResponse.json({ error: "无效的封面风格" }, { status: 400 });
    }
    const styleId = isCoverStyleId(requestedStyle)
      ? requestedStyle
      : DEFAULT_COVER_STYLE_ID;
    const customStyle =
      typeof body?.customStyle === "string" ? body.customStyle.trim() : "";
    if (withImage && styleId === "custom" && !customStyle) {
      return NextResponse.json(
        { error: "请先填写自定义封面风格描述" },
        { status: 400 }
      );
    }

    let combinedText = String(rawText || "").trim();
    if (sourceUrl && typeof sourceUrl === "string" && sourceUrl.trim().startsWith("http")) {
      const fetched = await fetchUrlText(sourceUrl.trim());
      combinedText = combinedText ? `${fetched}\n\n【补充说明】\n${combinedText}` : fetched;
    }

    if (!combinedText || combinedText.length < 20) {
      return NextResponse.json({ error: "请提供有效的外部链接或至少 20 字的原始素材" }, { status: 400 });
    }

    const draft = await rewriteForSeoGeo({
      rawText: combinedText,
      sourceUrl: sourceUrl || undefined,
      targetType: targetType === "news" ? "news" : "knowledge",
    });

    let coverError: string | undefined;
    if (withImage) {
      const preset = getCoverStylePreset(styleId);
      const headline =
        preset?.allowHeadline === true
          ? await generateCoverHeadline({
              title: draft.title,
              summary: draft.summary,
            })
          : undefined;
      const result = await generateCoverImageDetailed(
        buildCoverPrompt({
          title: draft.title,
          summary: draft.summary,
          category: draft.category,
          styleId,
          customStyle,
          headline,
        }),
        draft.slug,
        getCoverStyleSize(styleId)
      );
      if (result.image) {
        draft.coverImage = result.image;
        draft.coverAspect = getCoverAspect(styleId);
      } else {
        coverError = result.error || "封面生成失败";
      }
    }

    return NextResponse.json({
      ok: true,
      draft,
      ...(coverError ? { coverError } : {}),
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "AI 解析重构失败";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
