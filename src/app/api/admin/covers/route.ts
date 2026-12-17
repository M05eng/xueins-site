import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getArticleBySlug, updateArticleCover } from "@/lib/content";
import { generateCoverHeadline, generateCoverImageDetailed } from "@/lib/ai";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  DEFAULT_COVER_STYLE_ID,
  isCoverStyleId,
  buildCoverPrompt,
  getCoverAspect,
  getCoverStylePreset,
  getCoverStyleSize,
} from "@/lib/cover-styles";

export async function POST(req: Request) {
  try {
    if (!isAdminAuthenticated()) {
      return NextResponse.json({ error: "请先登录后台" }, { status: 401 });
    }

    if (!process.env.IMAGE_API_KEY?.trim()) {
      return NextResponse.json(
        { error: "IMAGE_API_KEY 未配置，无法生成封面；请先配置图片生成服务。" },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => null);
    const targetType = body?.targetType;
    const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
    if (targetType !== "knowledge" && targetType !== "news") {
      return NextResponse.json({ error: "无效的内容类型" }, { status: 400 });
    }
    if (!slug) {
      return NextResponse.json({ error: "缺少文章 slug" }, { status: 400 });
    }

    const requestedStyleId = body?.styleId;
    if (requestedStyleId !== undefined && !isCoverStyleId(requestedStyleId)) {
      return NextResponse.json({ error: "无效的封面风格" }, { status: 400 });
    }
    const styleId = isCoverStyleId(requestedStyleId)
      ? requestedStyleId
      : DEFAULT_COVER_STYLE_ID;
    const customStyle =
      typeof body?.customStyle === "string" ? body.customStyle.trim() : "";
    if (styleId === "custom" && !customStyle) {
      return NextResponse.json(
        { error: "请填写自定义封面风格描述" },
        { status: 400 }
      );
    }

    const article = getArticleBySlug(targetType, slug);
    if (!article) {
      return NextResponse.json({ error: "文章不存在" }, { status: 404 });
    }

    const headline =
      getCoverStylePreset(styleId)?.allowHeadline === true
        ? await generateCoverHeadline({
            title: article.title,
            summary: article.summary,
          })
        : undefined;

    const result = await generateCoverImageDetailed(
      buildCoverPrompt({
        title: article.title,
        summary: article.summary,
        category: article.category,
        styleId,
        customStyle,
        headline,
      }),
      `${targetType}-${article.slug}`,
      getCoverStyleSize(styleId)
    );
    if (!result.image) {
      return NextResponse.json(
        {
          error:
            result.error || "封面生成失败，请检查图片生成服务的 Key、模型和额度。",
        },
        { status: 502 }
      );
    }
    const coverImage = result.image;

    const updated = updateArticleCover(
      targetType,
      article.slug,
      coverImage,
      getCoverAspect(styleId)
    );
    if (!updated) {
      return NextResponse.json({ error: "封面写入文章失败" }, { status: 500 });
    }

    revalidatePath("/");
    revalidatePath("/knowledge");
    revalidatePath("/news");
    revalidatePath(`/${targetType}/${article.slug}`);

    return NextResponse.json({ ok: true, coverImage });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "封面生成失败" },
      { status: 500 }
    );
  }
}
