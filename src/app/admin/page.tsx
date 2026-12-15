"use client";

import { useState } from "react";
import type { GeneratedArticleDraft } from "@/lib/ai";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [targetType, setTargetType] = useState<"knowledge" | "news">("knowledge");
  const [sourceUrl, setSourceUrl] = useState("");
  const [rawText, setRawText] = useState("");
  const [withImage, setWithImage] = useState(true);
  const [loading, setLoading] = useState(false);
  const [fetchingNews, setFetchingNews] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [msg, setMsg] = useState("");
  const [draft, setDraft] = useState<GeneratedArticleDraft | null>(null);

  const handleAutoFetchNews = async () => {
    setFetchingNews(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/fetch-news", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, maxCount: 2, withImage }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "自动抓取失败");
      setMsg(
        `海外热点扫描完成（匹配 ${data.scanned} 条），已自动 AI 打乱洗稿并发布 ${data.publishedCount} 篇新资讯到 /news！`
      );
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "自动抓取失败");
    } finally {
      setFetchingNews(false);
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, sourceUrl, rawText, targetType, withImage }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "生成失败");
      setDraft(data.draft);
      setMsg("已彻底打乱原文并重构为 SEO / GEO 友好草稿，请预览微调后点击发布。");
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "生成失败");
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!draft) return;
    setPublishing(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password,
          targetType,
          ...draft,
          sourceNote: sourceUrl ? "整理自公开行业信源 · 大头哥实战重构" : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "发布失败");
      setMsg(`发布成功！文章地址：${data.url}`);
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "发布失败");
    } finally {
      setPublishing(false);
    }
  };

  const handleMdUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const slug = file.name.replace(/\.md$/i, "");
    setDraft({
      title: slug,
      slug,
      category: targetType === "knowledge" ? "起号与风控" : "算法动态",
      summary: "从本地 Markdown 文件导入",
      readTime: "4 分钟",
      content: text,
      datougeTake: "",
      faqs: [],
      imagePrompt: "",
    });
    setMsg(`已载入本地 Markdown 文件：${file.name}，确认标题后点击发布即可上线。`);
  };

  return (
    <div className="bg-velvet py-12">
      <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-obsidian">内容发布与 AI 洗稿生图后台</h1>
            <p className="mt-1 text-xs text-slate-600">
              支持自动抓取海外 INS 热门新闻、粘贴链接/素材 AI 打乱洗稿生图，以及本地 .md 文件直接上传。
            </p>
          </div>
          <button
            type="button"
            disabled={fetchingNews}
            onClick={handleAutoFetchNews}
            className="rounded-xl bg-obsidian px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-cobalt disabled:opacity-60"
          >
            {fetchingNews ? "正在扫描海外热点并洗稿..." : "一键抓取海外热门 INS 新闻"}
          </button>
        </div>

        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-obsidian">管理密码 *</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="默认 datouge2026（可在 .env 修改）"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-cobalt"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-obsidian">发布目标栏目</label>
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value as "knowledge" | "news")}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-cobalt"
            >
              <option value="knowledge">实战知识库 (/knowledge)</option>
              <option value="news">INS 行业新闻 (/news)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-obsidian">或直接导入 .md 文件</label>
            <input
              type="file"
              accept=".md"
              onChange={handleMdUpload}
              className="mt-1.5 block w-full text-xs text-slate-600"
            />
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="text-sm font-bold text-obsidian">AI 链接抓取 / 素材强制打乱重构</div>
          <input
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="粘贴外部文章链接（如 https://...），后端将自动抓取正文并打乱重写"
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-cobalt"
          />
          <textarea
            rows={4}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="或者直接粘贴原始文字素材 / 核心观点..."
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-cobalt"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={withImage}
                onChange={(e) => setWithImage(e.target.checked)}
              />
              同时调用 AI 生成克制高级风封面配图
            </label>
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerate}
              className="rounded-xl bg-cobalt px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? "正在抓取并打乱重构..." : "一键 AI 洗稿 + 生图"}
            </button>
          </div>
          {msg && <p className="text-xs font-medium text-cobalt">{msg}</p>}
        </div>

        {draft && (
          <div className="space-y-4 rounded-2xl border border-cobalt/30 bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-obsidian">草稿预览与微调</div>
              <button
                type="button"
                disabled={publishing}
                onClick={handlePublish}
                className="rounded-xl bg-obsidian px-6 py-2 text-sm font-semibold text-white hover:bg-cobalt disabled:opacity-60"
              >
                {publishing ? "发布中..." : "确认发布上线"}
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold"
                placeholder="SEO 标题"
              />
              <input
                value={draft.slug}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                className="rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm"
                placeholder="URL Slug"
              />
            </div>
            <input
              value={draft.summary}
              onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs"
              placeholder="省流摘要"
            />
            {draft.coverImage && (
              <img src={draft.coverImage} alt="AI Cover" className="max-h-56 rounded-xl border object-cover" />
            )}
            <textarea
              rows={12}
              value={draft.content}
              onChange={(e) => setDraft({ ...draft, content: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-4 font-mono text-xs leading-relaxed"
            />
          </div>
        )}
      </div>
    </div>
  );
}
