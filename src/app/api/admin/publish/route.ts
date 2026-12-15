import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { saveArticle, ContentType } from "@/lib/content";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const expected = process.env.ADMIN_PASSWORD || "datouge2026";
    if (body?.password !== expected) {
      return NextResponse.json({ error: "管理密码错误" }, { status: 401 });
    }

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
