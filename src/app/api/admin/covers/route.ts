import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getArticleBySlug, updateArticleCover } from "@/lib/content";
import { generateCoverImageDetailed } from "@/lib/ai";
import { isAdminAuthenticated } from "@/lib/admin-auth";

function buildCoverPrompt(input: {
  title: string;
  summary: string;
  category: string;
}) {
  const title = input.title.replace(/\s+/g, " ").slice(0, 120);
  const summary = input.summary.replace(/\s+/g, " ").slice(0, 220);
  return [
    "Create a premium editorial cover image for a Chinese B2B Instagram growth article.",
    `Topic: ${title}.`,
    `Context: ${summary}.`,
    `Category: ${input.category}.`,
    "Visual direction: obsidian-black background, restrained cobalt-blue accents, architectural studio lighting, clean minimalist composition, subtle professional social-media analytics motifs, no people unless relevant, no text, no words, no logos, no watermarks. Square 1:1 composition.",
  ].join(" ");
}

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

    const article = getArticleBySlug(targetType, slug);
    if (!article) {
      return NextResponse.json({ error: "文章不存在" }, { status: 404 });
    }

    const result = await generateCoverImageDetailed(
      buildCoverPrompt({
        title: article.title,
        summary: article.summary,
        category: article.category,
      }),
      `${targetType}-${article.slug}`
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

    const updated = updateArticleCover(targetType, article.slug, coverImage);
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
