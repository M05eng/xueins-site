import type { Metadata } from "next";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://xueins.com"
).replace(/\/+$/, "");

export const SITE_NAME = "大头哥讲ins";
export const SITE_ALIASES = ["大头哥ins", "12点上线大头哥"];
export const CONTACT_EMAIL = "xiaommu05@gmail.com";
export const SITE_DESCRIPTION =
  "面向外贸工厂、跨境电商与个人创业者。不讲虚理论，不承诺一夜爆粉。这里有持续更新的一线起号、养号与 Reels 运营笔记，以及免费的账号与网络环境自检工具。";
export const DEFAULT_OG_IMAGE = "/og-image.png";

export function buildPageMetadata(params: {
  title: string;
  description: string;
  path: string;
  image?: string;
}): Metadata {
  const image = params.image || DEFAULT_OG_IMAGE;
  const path = params.path.startsWith("/") ? params.path : `/${params.path}`;
  return {
    title: params.title,
    description: params.description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      title: params.title,
      description: params.description,
      url: path,
      siteName: SITE_NAME,
      locale: "zh_CN",
      images: [{ url: image, width: 1200, height: 630, alt: params.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: params.title,
      description: params.description,
      images: [image],
    },
  };
}

export const DOUYIN_PROFILE_URL =
  "https://www.douyin.com/user/MS4wLjABAAAARbZCcpkCDW2mynoPBre3yPc-6GCqC1z67cDpG34k0mY";
export const XIAOHONGSHU_PROFILE_URL =
  "https://www.xiaohongshu.com/user/profile/5bfa1e5995485a0001d843fd";
export const SOCIAL_PROFILE_URLS = [DOUYIN_PROFILE_URL, XIAOHONGSHU_PROFILE_URL];

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

const EXPERTISE_TOPICS = [
  "Instagram 自然流",
  "Instagram 起号与养号",
  "Reels 算法与运营",
  "Instagram 账号风控",
  "跨境网络与 IP 纯净度",
  "跨境电商获客",
  "外贸询盘转化",
];

const PERSON_REFERENCE = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: SITE_NAME,
  url: SITE_URL,
};

const ORGANIZATION_REFERENCE = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: SITE_NAME,
  url: SITE_URL,
};

export const siteStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: SITE_NAME,
      alternateName: SITE_ALIASES,
      url: SITE_URL,
      email: CONTACT_EMAIL,
      description:
        "大头哥讲ins 是面向外贸工厂、跨境电商与个人创业者的 Instagram 自然流实战内容与工具站点。",
      sameAs: SOCIAL_PROFILE_URLS,
      founder: { "@id": PERSON_ID },
      knowsAbout: EXPERTISE_TOPICS,
    },
    {
      "@type": "Person",
      "@id": PERSON_ID,
      name: SITE_NAME,
      alternateName: ["大头哥", ...SITE_ALIASES],
      url: SITE_URL,
      email: CONTACT_EMAIL,
      jobTitle: "Instagram 自然流实战创作者",
      description:
        "「大头哥讲ins」主理人，专注 Instagram 自然流起号、Reels 运营、账号风控与外贸询盘转化。",
      sameAs: SOCIAL_PROFILE_URLS,
      worksFor: { "@id": ORGANIZATION_ID },
      knowsAbout: EXPERTISE_TOPICS,
    },
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name: SITE_NAME,
      alternateName: SITE_ALIASES,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      inLanguage: "zh-CN",
      publisher: { "@id": ORGANIZATION_ID },
    },
  ],
};

export function getArticleUrl(type: "knowledge" | "news", slug: string) {
  return `${SITE_URL}/${type}/${slug}`;
}

function absoluteAssetUrl(value: string) {
  if (/^https?:\/\//i.test(value) || value.startsWith("data:")) return value;
  if (value.startsWith("//")) return `https:${value}`;
  return `${SITE_URL}${value.startsWith("/") ? value : `/${value}`}`;
}

export function buildArticleJsonLd(params: {
  type: "knowledge" | "news";
  slug: string;
  title: string;
  description: string;
  date: string;
  category: string;
  coverImage?: string;
}) {
  const url = getArticleUrl(params.type, params.slug);
  return {
    "@context": "https://schema.org",
    "@type": params.type === "news" ? "NewsArticle" : "Article",
    "@id": `${url}#article`,
    headline: params.title,
    description: params.description,
    datePublished: params.date,
    dateModified: params.date,
    inLanguage: "zh-CN",
    articleSection: params.category,
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    author: PERSON_REFERENCE,
    publisher: ORGANIZATION_REFERENCE,
    isPartOf: {
      "@id": WEBSITE_ID,
    },
    ...(params.coverImage
      ? { image: absoluteAssetUrl(params.coverImage) }
      : {}),
  };
}

export function buildFaqJsonLd(params: {
  type: "knowledge" | "news";
  slug: string;
  title: string;
  faqs: { q: string; a: string }[];
}) {
  const articleUrl = getArticleUrl(params.type, params.slug);
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${articleUrl}#faq`,
    url: articleUrl,
    name: `${params.title} - 常见问题解答`,
    inLanguage: "zh-CN",
    author: PERSON_REFERENCE,
    publisher: ORGANIZATION_REFERENCE,
    mainEntity: params.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.a,
      },
    })),
  };
}

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
