import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { deleteArticle, getAllArticles } from "@/lib/content";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const CONTENT_TYPES = ["knowledge", "news"] as const;

function articleSummary(type: (typeof CONTENT_TYPES)[number]) {
  return getAllArticles(type).map((article) => ({
    slug: article.slug,
    title: article.title,
    date: article.date,
    category: article.category,
    coverImage: article.coverImage,
  }));
}

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "请先登录后台" }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    articles: {
      knowledge: articleSummary("knowledge"),
      news: articleSummary("news"),
    },
  });
}

export async function DELETE(req: Request) {
  try {
    if (!isAdminAuthenticated()) {
      return NextResponse.json({ error: "请先登录后台" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);

    const targetType = body?.targetType;
    if (targetType !== "knowledge" && targetType !== "news") {
      return NextResponse.json({ error: "无效的内容类型" }, { status: 400 });
    }

    const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
    if (!slug) {
      return NextResponse.json({ error: "缺少文章 slug" }, { status: 400 });
    }

    const deleted = deleteArticle(targetType, slug);
    if (!deleted) {
      return NextResponse.json({ error: "文章不存在或已被删除" }, { status: 404 });
    }

    revalidatePath("/");
    revalidatePath("/knowledge");
    revalidatePath("/news");
    revalidatePath(`/${targetType}/${slug}`);

    return NextResponse.json({ ok: true, slug, targetType });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "删除失败" },
      { status: 500 }
    );
  }
}
