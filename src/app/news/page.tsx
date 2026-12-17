import Link from "next/link";
import type { Metadata } from "next";
import { getAllArticles } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "INS 行业新闻：Instagram 算法动态与平台政策追踪 | 大头哥讲ins",
  description:
    "追踪 Instagram 算法、Reels 推荐、AI 内容治理与 Meta 平台政策变化，提供外贸工厂和跨境卖家可执行的实战解读。",
  path: "/news",
});

export default function NewsListPage() {
  const articles = getAllArticles("news");
  return (
    <div className="bg-velvet py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cobalt">
            <span className="h-px w-6 bg-cobalt/50" />
            Industry News
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-obsidian">INS 行业新闻</h1>
          <p className="mt-2 text-sm text-slate-600">
            海外一手算法与平台政策追踪 · 经大头哥实战重构与深度解读。
          </p>
        </div>

        <div className="mt-10 grid auto-rows-fr gap-6 md:grid-cols-2">
          {articles.map((a) => (
            <Link
              key={a.slug}
              href={`/news/${a.slug}`}
              className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-cobalt/30 hover:shadow-card-hover"
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-cobalt">{a.category}</span>
                <span className="tabular-nums">{a.date}</span>
              </div>
              <h2 className="mt-3 text-lg font-bold text-obsidian">{a.title}</h2>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">{a.summary}</p>
              {a.datougeTake && (
                <div className="mt-4 rounded-lg border border-blue-100/80 border-l-2 border-l-cobalt bg-blue-50/80 p-3 text-xs text-slate-700">
                  <strong className="text-obsidian">大头哥实战解读：</strong>
                  {a.datougeTake}
                </div>
              )}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
