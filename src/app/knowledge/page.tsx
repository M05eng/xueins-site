import Link from "next/link";
import type { Metadata } from "next";
import { getAllArticles } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Instagram 实战知识库：起号、养号与 Reels 运营笔记 | 大头哥讲ins",
  description:
    "持续更新 Instagram 自然流实战笔记：新号防封、住宅 IP、Reels 200 播放突破、Bio 优化与海外询盘转化。",
  path: "/knowledge",
});

export default function KnowledgeListPage() {
  const articles = getAllArticles("knowledge");
  return (
    <div className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cobalt">
            <span className="h-px w-6 bg-cobalt/50" />
            Field Notes
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-obsidian">实战知识库</h1>
          <p className="mt-2 text-sm text-slate-600">
            面向 SEO / GEO 持续沉淀的 Instagram 起号、风控排查、Reels 算法与外贸询盘笔记。
          </p>
        </div>

        <div className="mt-10 grid auto-rows-fr gap-6 md:grid-cols-3">
          {articles.map((a) => (
            <Link
              key={a.slug}
              href={`/knowledge/${a.slug}`}
              className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-cobalt/30 hover:shadow-card-hover"
            >
              {a.coverImage && (
                <img
                  src={a.coverImage}
                  alt={a.title}
                  className={`mb-4 w-full rounded-xl object-cover ${
                    a.coverAspect === "16:9" ? "aspect-video" : "h-40"
                  }`}
                />
              )}
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="rounded bg-velvet px-2.5 py-1 font-medium text-obsidian">
                  {a.category}
                </span>
                <span className="tabular-nums">{a.date}</span>
              </div>
              <h2 className="mt-4 text-base font-bold text-obsidian">{a.title}</h2>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">{a.summary}</p>
              <div className="mt-4 text-xs font-semibold text-cobalt">阅读全文 · {a.readTime} →</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
