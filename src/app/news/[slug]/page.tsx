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

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const article = getArticleBySlug("news", params.slug);
  if (!article) {
    return {
      title: "新闻未找到 | 大头哥讲ins",
      robots: { index: false, follow: false },
    };
  }
  const url = getArticleUrl("news", article.slug);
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

export default function NewsDetailPage({ params }: { params: { slug: string } }) {
  const article = getArticleBySlug("news", params.slug);
  if (!article) notFound();

  const articleJsonLd = buildArticleJsonLd({
    type: "news",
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
          type: "news",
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
          href="/news"
          className="text-xs font-medium text-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-blue-700"
        >
          ← 返回 INS 行业新闻
        </Link>
        <div className="mt-6 flex items-center gap-3 text-xs text-slate-500">
          <span className="font-semibold text-cobalt">{article.category}</span>
          <span className="tabular-nums">{article.date}</span>
          {article.sourceNote && <span>{article.sourceNote}</span>}
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-obsidian sm:text-3xl">
          {article.title}
        </h1>

        {article.datougeTake && (
          <div className="mt-6 rounded-xl border border-blue-100/80 border-l-4 border-l-cobalt bg-blue-50/90 p-4 text-sm leading-relaxed text-obsidian shadow-sm">
            <div className="text-xs font-bold text-cobalt">大头哥实战解读</div>
            <p className="mt-1">{article.datougeTake}</p>
          </div>
        )}

        <ArticleReader html={article.html} faqs={article.faqs} />
      </div>
    </article>
  );
}
