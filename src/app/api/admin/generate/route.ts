import { NextResponse } from "next/server";
import { fetchUrlText, rewriteForSeoGeo, generateCoverImage } from "@/lib/ai";
import { isAdminAuthenticated } from "@/lib/admin-auth";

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

    const { sourceUrl, rawText, targetType, withImage } = await req.json();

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

    if (withImage && draft.imagePrompt) {
      const cover = await generateCoverImage(draft.imagePrompt, draft.slug);
      if (cover) draft.coverImage = cover;
    }

    return NextResponse.json({
      ok: true,
      draft,
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "AI 解析重构失败";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
