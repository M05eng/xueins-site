import * as cheerio from "cheerio";
import {
  fetchArticleSource,
  rewriteForSeoGeo,
  generateCoverHeadline,
  generateCoverImageDetailed,
} from "./ai";
import {
  buildCoverPrompt,
  DEFAULT_COVER_STYLE_ID,
  getCoverAspect,
  getCoverStylePreset,
  getCoverStyleSize,
  type CoverStyleId,
} from "./cover-styles";
import { getAllArticles, saveArticle } from "./content";
import { saveSourceCoverImage } from "./source-cover";

const RSS_FEEDS = [
  {
    url: "https://www.socialmediatoday.com/feeds/news/",
    instagramTagged: false,
  },
  {
    url: "https://techcrunch.com/tag/instagram/feed/",
    instagramTagged: true,
  },
];

const IG_KEYWORDS = /\b(?:instagram|insta|reels|ig)\b/i;

export async function fetchAndPublishHotInsNews(options: {
  maxCount?: number;
  withImage?: boolean;
  styleId?: CoverStyleId;
  customCoverStyle?: string;
}) {
  const maxCount = options.maxCount ?? 2;
  const styleId = options.styleId || DEFAULT_COVER_STYLE_ID;
  const existing = getAllArticles("news");
  const existingTitles = new Set(existing.map((a) => a.title));
  const candidates: { title: string; link: string }[] = [];

  for (const feed of RSS_FEEDS) {
    try {
      const res = await fetch(feed.url, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; XueinsBot/1.0)" },
      });
      if (!res.ok) continue;
      const xml = await res.text();
      const $ = cheerio.load(xml, { xmlMode: true });
      $("item").each((_, el) => {
        const title = $(el).find("title").first().text().trim();
        const link = $(el).find("link").first().text().trim();
        if (title && link && (feed.instagramTagged || IG_KEYWORDS.test(title))) {
          candidates.push({ title, link });
        }
      });
    } catch {
      // Ignore single feed failure
    }
  }

  const published: { slug: string; title: string; sourceUrl: string }[] = [];

  for (const item of candidates) {
    if (published.length >= maxCount) break;
    try {
      const source = await fetchArticleSource(item.link);
      const rawText = source.text;
      if (rawText.length < 120) continue;

      const draft = await rewriteForSeoGeo({
        rawText,
        sourceUrl: item.link,
        targetType: "news",
      });

      if (existingTitles.has(draft.title)) continue;

      if (options.withImage) {
        let coverFromSource = false;
        if (source.imageUrl) {
          const savedSourceImage = await saveSourceCoverImage(
            source.imageUrl,
            draft.slug,
            item.link
          );
          if (savedSourceImage) {
            draft.coverImage = savedSourceImage;
            draft.coverAspect =
              source.imageWidth && source.imageHeight
                ? source.imageWidth >= source.imageHeight
                  ? "16:9"
                  : "1:1"
                : undefined;
            coverFromSource = true;
          }
        }

        if (!coverFromSource) {
          const preset = getCoverStylePreset(styleId);
          const headline =
            preset?.allowHeadline === true
              ? await generateCoverHeadline({
                  title: draft.title,
                  summary: draft.summary,
                })
              : undefined;
          const result = await generateCoverImageDetailed(
            buildCoverPrompt({
              title: draft.title,
              summary: draft.summary,
              category: draft.category || "算法动态",
              styleId,
              customStyle: options.customCoverStyle,
              headline,
            }),
            draft.slug,
            getCoverStyleSize(styleId)
          );
          if (result.image) {
            draft.coverImage = result.image;
            draft.coverAspect = getCoverAspect(styleId);
          }
        }
      }

      const slug = saveArticle(
        "news",
        {
          slug: draft.slug,
          title: draft.title,
          category: draft.category || "算法动态",
          summary: draft.summary,
          readTime: draft.readTime || "3 分钟",
          coverImage: draft.coverImage,
          coverAspect: draft.coverAspect,
          sourceNote: "自动追踪海外一手信源 · 大头哥 AI 实战重构",
          datougeTake: draft.datougeTake,
          faqs: draft.faqs,
        },
        draft.content
      );

      existingTitles.add(draft.title);
      published.push({ slug, title: draft.title, sourceUrl: item.link });
    } catch {
      // Skip item on error
    }
  }

  return {
    scanned: candidates.length,
    publishedCount: published.length,
    published,
  };
}
