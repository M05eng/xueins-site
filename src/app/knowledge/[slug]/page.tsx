import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getArticleBySlug } from "@/lib/content";
import ArticleReader from "@/components/ArticleReader";
import {
  buildArticleJsonLd,
  buildFaqJsonLd,
  getArticleUrl,
  serializeJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const article = getArticleBySlug("knowledge", params.slug);
  if (!article) {
    return {
      title: "文章未找到 | 大头哥讲ins",
      robots: { index: false, follow: false },
    };
  }
  const url = getArticleUrl("knowledge", article.slug);
  return {
    title: `${article.title} | 大头哥讲ins`,
    description: article.summary,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.summary,
      url,
      siteName: "大头哥讲ins",
      locale: "zh_CN",
      publishedTime: article.date,
      modifiedTime: article.date,
      images: article.coverImage
        ? [{ url: article.coverImage, alt: article.title }]
        : [
            {
              url: "/og-image.png",
              width: 1200,
              height: 630,
              alt: article.title,
            },
          ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.summary,
      images: [article.coverImage || "/og-image.png"],
    },
  };
}

export default function KnowledgeDetailPage({ params }: { params: { slug: string } }) {
  const article = getArticleBySlug("knowledge", params.slug);
  if (!article) notFound();

  const articleJsonLd = buildArticleJsonLd({
    type: "knowledge",
    slug: article.slug,
    title: article.title,
    description: article.summary,
    date: article.date,
    category: article.category,
    coverImage: article.coverImage,
  });
  const faqJsonLd =
    article.faqs && article.faqs.length > 0
      ? buildFaqJsonLd({
          type: "knowledge",
          slug: article.slug,
          title: article.title,
          faqs: article.faqs,
        })
      : null;

  return (
    <article className="bg-white py-16 sm:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
        />
      )}
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Link
          href="/knowledge"
          className="text-xs font-medium text-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-blue-700"
        >
          ← 返回实战知识库
        </Link>

        <div className="mt-6 flex items-center gap-3 text-xs text-slate-500">
          <span className="rounded bg-velvet px-2.5 py-1 font-medium text-obsidian">
            {article.category}
          </span>
          <span className="tabular-nums">{article.date}</span>
          <span>预计阅读 {article.readTime}</span>
        </div>

        <h1 className="mt-4 text-2xl font-bold leading-tight tracking-tight text-obsidian sm:text-3xl">
          {article.title}
        </h1>

        <div className="mt-6 rounded-xl border border-slate-200/80 border-l-4 border-l-cobalt bg-velvet p-4 text-sm leading-relaxed text-slate-700 shadow-sm">
          <span className="font-semibold text-obsidian">省流结论：</span>
          {article.summary}
        </div>

        {article.coverImage && (
          <img
            src={article.coverImage}
            alt={article.title}
            className="mt-6 w-full rounded-2xl border border-slate-200 object-cover"
          />
        )}

        <ArticleReader html={article.html} faqs={article.faqs} />
      </div>
    </article>
  );
}
