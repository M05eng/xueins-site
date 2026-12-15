import Link from "next/link";
import type { Metadata } from "next";
import { getAllArticles } from "@/lib/content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "INS 行业新闻：Instagram 算法动态与平台政策追踪 | 大头哥讲ins",
  description:
    "追踪 Instagram 算法、Reels 推荐、AI 内容治理与 Meta 平台政策变化，提供外贸工厂和跨境卖家可执行的实战解读。",
};

export default function NewsListPage() {
  const articles = getAllArticles("news");
  return (
    <div className="bg-velvet py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-obsidian">INS 行业新闻</h1>
        <p className="mt-2 text-sm text-slate-600">
          海外一手算法与平台政策追踪 · 经大头哥实战重构与深度解读。
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {articles.map((a) => (
            <Link
              key={a.slug}
              href={`/news/${a.slug}`}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-cobalt/40"
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-cobalt">{a.category}</span>
                <span className="tabular-nums">{a.date}</span>
              </div>
              <h2 className="mt-3 text-lg font-bold text-obsidian">{a.title}</h2>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">{a.summary}</p>
              {a.datougeTake && (
                <div className="mt-4 rounded-lg border-l-2 border-cobalt bg-blue-50/60 p-3 text-xs text-slate-700">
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
