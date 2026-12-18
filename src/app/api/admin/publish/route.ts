import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { saveArticle, ContentType } from "@/lib/content";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export async function POST(req: Request) {
  try {
    if (!isAdminAuthenticated()) {
      return NextResponse.json({ error: "请先登录后台" }, { status: 401 });
    }

    const body = await req.json();

    const targetType: ContentType = body.targetType === "news" ? "news" : "knowledge";
    if (!body.title || !body.content) {
      return NextResponse.json({ error: "标题与正文不能为空" }, { status: 400 });
    }

    const slug = saveArticle(
      targetType,
      {
        slug: String(body.slug || `post-${Date.now()}`),
        title: String(body.title),
        category: String(body.category || (targetType === "knowledge" ? "起号与风控" : "算法动态")),
        date: body.date ? String(body.date) : undefined,
        summary: String(body.summary || ""),
        readTime: String(body.readTime || "4 分钟"),
        coverImage: body.coverImage ? String(body.coverImage) : undefined,
        coverAspect:
          body.coverAspect === "16:9" || body.coverAspect === "1:1"
            ? body.coverAspect
            : undefined,
        sourceNote: body.sourceNote ? String(body.sourceNote) : undefined,
        datougeTake: body.datougeTake ? String(body.datougeTake) : undefined,
        faqs: Array.isArray(body.faqs) ? body.faqs : [],
      },
      String(body.content)
    );

    revalidatePath("/");
    revalidatePath(`/${targetType}`);
    revalidatePath(`/${targetType}/${slug}`);

    return NextResponse.json({ ok: true, slug, url: `/${targetType}/${slug}` });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "发布失败";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
