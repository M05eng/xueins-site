import Link from "next/link";
import type { Metadata } from "next";
import DiagnosticWorkbench from "@/components/DiagnosticWorkbench";
import PainPointQuickCheck from "@/components/PainPointQuickCheck";
import ReelsPlaybook from "@/components/ReelsPlaybook";
import { getAllArticles } from "@/lib/content";
import { SITE_DESCRIPTION, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "大头哥讲ins：Instagram 自然流实战手册 | xueins.com",
  description: SITE_DESCRIPTION,
  path: "/",
});

export default function HomePage() {
  const knowledge = getAllArticles("knowledge").slice(0, 3);
  const news = getAllArticles("news").slice(0, 4);

  return (
    <div>
      {/* Obsidian Hero */}
      <section className="relative isolate overflow-hidden bg-[#0D1117] pb-24 pt-16 text-white sm:pt-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="hero-cobalt-glow absolute inset-0" />
          <div className="hero-perspective-grid" />
        </div>
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-5xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.045] px-3.5 py-1 text-xs font-medium text-slate-300 shadow-[0_1px_0_rgba(255,255,255,0.05)_inset] backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-cobalt shadow-[0_0_14px_rgba(30,78,216,0.9)]" />
              面向外贸工厂 · 跨境电商 · 个人创业者
            </div>
            <h1 className="mx-auto mt-6 max-w-5xl text-3xl font-bold leading-[1.15] tracking-[-0.035em] text-white sm:text-5xl lg:whitespace-nowrap lg:text-[44px]">
              大头哥讲ins：Instagram 自然流实战手册
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              不讲虚理论，不承诺一夜爆粉。这里有持续更新的一线起号、养号与 Reels 运营笔记，以及免费的账号与网络环境自检工具。
            </p>
          </div>

          <div className="mt-10 sm:mt-12">
            <DiagnosticWorkbench darkHero />
          </div>
        </div>
      </section>

      <PainPointQuickCheck />

      <ReelsPlaybook />

      {/* Knowledge Base Section (3 Equal Columns) */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-obsidian">实战知识库精选</h2>
              <p className="mt-1 text-sm text-slate-600">持续更新的 Instagram 自然流一线实操笔记</p>
            </div>
            <Link href="/knowledge" className="text-sm font-semibold text-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-blue-700">
              查看全部 →
            </Link>
          </div>

          <div className="mt-8 grid auto-rows-fr gap-6 md:grid-cols-3">
            {knowledge.map((item) => (
              <Link
                key={item.slug}
                href={`/knowledge/${item.slug}`}
                className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-cobalt/30 hover:shadow-card-hover"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="rounded bg-velvet px-2.5 py-1 font-medium text-obsidian">
                    {item.category}
                  </span>
                  <span className="tabular-nums">{item.date}</span>
                </div>
                <h3 className="mt-4 text-base font-bold leading-snug text-obsidian">
                  {item.title}
                </h3>
                <p className="mt-2.5 flex-1 text-xs leading-relaxed text-slate-600">
                  {item.summary}
                </p>
                <div className="mt-4 text-xs font-semibold tabular-nums text-cobalt">
                  阅读全文 · {item.readTime} →
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* INS Industry News Section (Separate Section, Equal Height) */}
      <section className="border-t border-slate-200/80 bg-velvet py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-obsidian">INS 行业新闻速递</h2>
              <p className="mt-1 text-sm text-slate-600">追踪海外一手算法与平台政策变化 · 大头哥实战解读</p>
            </div>
            <Link href="/news" className="text-sm font-semibold text-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-blue-700">
              全部资讯 →
            </Link>
          </div>

          <div className="mt-8 grid auto-rows-fr gap-6 md:grid-cols-2">
            {news.map((item) => (
              <Link
                key={item.slug}
                href={`/news/${item.slug}`}
                className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-cobalt/30 hover:shadow-card-hover"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium text-cobalt">{item.category}</span>
                  <span className="tabular-nums">{item.date}</span>
                </div>
                <h3 className="mt-3 text-base font-bold text-obsidian">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.summary}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
