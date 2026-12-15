import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { fetchAndPublishHotInsNews } from "@/lib/news-fetcher";

export async function POST(req: Request) {
  try {
    const cronHeader = req.headers.get("x-cron-secret");
    const expectedCron = process.env.CRON_SECRET || "datouge_cron_2026";
    const expectedAdmin = process.env.ADMIN_PASSWORD || "datouge2026";

    let body: { password?: string; maxCount?: number; withImage?: boolean } = {};
    try {
      body = await req.json();
    } catch {
      // Allow empty body for cron calls
    }

    const authorized =
      (cronHeader && cronHeader === expectedCron) ||
      (body.password && body.password === expectedAdmin);

    if (!authorized) {
      return NextResponse.json({ error: "无权限执行自动抓取" }, { status: 401 });
    }

    const result = await fetchAndPublishHotInsNews({
      maxCount: body.maxCount ?? 2,
      withImage: body.withImage ?? false,
    });

    revalidatePath("/");
    revalidatePath("/news");

    return NextResponse.json({
      ok: true,
      ...result,
      demoMode: !process.env.LLM_API_KEY?.trim(),
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "自动抓取失败" },
      { status: 500 }
    );
  }
}
