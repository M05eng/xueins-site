import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { marked } from "marked";

export type ContentType = "knowledge" | "news";

export interface FaqItem {
  q: string;
  a: string;
}

export interface ArticleMeta {
  slug: string;
  title: string;
  category: string;
  date: string;
  summary: string;
  readTime: string;
  coverImage?: string;
  coverAspect?: "1:1" | "16:9";
  sourceNote?: string;
  datougeTake?: string;
  faqs?: FaqItem[];
}

export interface Article extends ArticleMeta {
  content: string;
  html: string;
}

const CONTENT_ROOT = path.join(process.cwd(), "content");

function getDir(type: ContentType) {
  const dir = path.join(CONTENT_ROOT, type);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function getAllArticles(type: ContentType): ArticleMeta[] {
  const dir = getDir(type);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
  const items = files.map((file) => {
    const slug = file.replace(/\.md$/, "");
    const raw = fs.readFileSync(path.join(dir, file), "utf-8");
    const { data } = matter(raw);
    return {
      slug,
      title: String(data.title || slug),
      category: String(data.category || (type === "knowledge" ? "起号与风控" : "算法动态")),
      date: String(data.date || new Date().toISOString().slice(0, 10)),
      summary: String(data.summary || ""),
      readTime: String(data.readTime || "4 分钟"),
      coverImage: data.coverImage ? String(data.coverImage) : undefined,
      coverAspect:
        data.coverAspect === "16:9" || data.coverAspect === "1:1"
          ? data.coverAspect
          : undefined,
      sourceNote: data.sourceNote ? String(data.sourceNote) : undefined,
      datougeTake: data.datougeTake ? String(data.datougeTake) : undefined,
      faqs: Array.isArray(data.faqs) ? data.faqs : [],
    };
  });
  return items.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getArticleBySlug(type: ContentType, slug: string): Article | null {
  const safeSlug = slug.replace(/[^a-zA-Z0-9-_]/g, "");
  const filePath = path.join(getDir(type), `${safeSlug}.md`);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(raw);
  const html = marked.parse(content, { async: false }) as string;
  return {
    slug: safeSlug,
    title: String(data.title || safeSlug),
    category: String(data.category || "实战笔记"),
    date: String(data.date || new Date().toISOString().slice(0, 10)),
    summary: String(data.summary || ""),
    readTime: String(data.readTime || "4 分钟"),
    coverImage: data.coverImage ? String(data.coverImage) : undefined,
    coverAspect:
      data.coverAspect === "16:9" || data.coverAspect === "1:1"
        ? data.coverAspect
        : undefined,
    sourceNote: data.sourceNote ? String(data.sourceNote) : undefined,
    datougeTake: data.datougeTake ? String(data.datougeTake) : undefined,
    faqs: Array.isArray(data.faqs) ? data.faqs : [],
    content,
    html,
  };
}

export function saveArticle(
  type: ContentType,
  meta: Omit<ArticleMeta, "date"> & { date?: string },
  body: string
): string {
  const dir = getDir(type);
  const safeSlug =
    meta.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || `post-${Date.now()}`;
  const frontmatter: Record<string, unknown> = {
    title: meta.title,
    category: meta.category,
    date: meta.date || new Date().toISOString().slice(0, 10),
    summary: meta.summary,
    readTime: meta.readTime || "4 分钟",
  };
  if (meta.coverImage) frontmatter.coverImage = meta.coverImage;
  if (meta.coverAspect) frontmatter.coverAspect = meta.coverAspect;
  if (meta.sourceNote) frontmatter.sourceNote = meta.sourceNote;
  if (meta.datougeTake) frontmatter.datougeTake = meta.datougeTake;
  if (meta.faqs && meta.faqs.length > 0) frontmatter.faqs = meta.faqs;

  const md = matter.stringify(body.trim() + "\n", frontmatter);
  fs.writeFileSync(path.join(dir, `${safeSlug}.md`), md, "utf-8");
  return safeSlug;
}

export function updateArticleCover(
  type: ContentType,
  slug: string,
  coverImage: string,
  coverAspect?: "1:1" | "16:9"
): boolean {
  const safeSlug = slug.replace(/[^a-zA-Z0-9-_]/g, "");
  if (!safeSlug) return false;
  const filePath = path.join(getDir(type), `${safeSlug}.md`);
  if (!fs.existsSync(filePath)) return false;

  const raw = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(raw);
  data.coverImage = coverImage;
  if (coverAspect) data.coverAspect = coverAspect;
  fs.writeFileSync(filePath, matter.stringify(content, data), "utf-8");
  return true;
}

export function deleteArticle(type: ContentType, slug: string): boolean {
  const safeSlug = slug.replace(/[^a-zA-Z0-9-_]/g, "");
  if (!safeSlug) return false;
  const filePath = path.join(getDir(type), `${safeSlug}.md`);
  if (!fs.existsSync(filePath)) return false;
  fs.unlinkSync(filePath);
  return true;
}
