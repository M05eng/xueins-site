import { NextResponse } from "next/server";
import { fetchUrlText, rewriteForSeoGeo, generateCoverImage } from "@/lib/ai";

export async function POST(req: Request) {
  try {
    const { password, sourceUrl, rawText, targetType, withImage } = await req.json();
    const expected = process.env.ADMIN_PASSWORD || "datouge2026";
    if (password !== expected) {
      return NextResponse.json({ error: "管理密码错误" }, { status: 401 });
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

    if (withImage && draft.imagePrompt) {
      const cover = await generateCoverImage(draft.imagePrompt, draft.slug);
      if (cover) draft.coverImage = cover;
    }

    return NextResponse.json({
      ok: true,
      draft,
      demoMode: !process.env.LLM_API_KEY?.trim(),
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "AI 解析重构失败";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
