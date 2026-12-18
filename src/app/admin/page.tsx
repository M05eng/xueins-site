"use client";

import Link from "next/link";
import { useEffect, useState, type ChangeEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { GeneratedArticleDraft } from "@/lib/ai";
import {
  COVER_STYLE_PRESETS,
  CUSTOM_COVER_STYLE_ID,
  DEFAULT_COVER_STYLE_ID,
  isCoverStyleId,
  type CoverStyleId,
} from "@/lib/cover-styles";

type TargetType = "knowledge" | "news";
type MessageTone = "info" | "success" | "error";
type KeyState = "loading" | "ready" | "missing" | "error";

interface AdminArticle {
  slug: string;
  title: string;
  date: string;
  category: string;
  coverImage?: string;
}

interface KeyStatusResponse {
  ok: boolean;
  llm: { configured: boolean; model: string };
  image: { configured: boolean; model: string };
}

interface ArticlesResponse {
  ok: boolean;
  articles: {
    knowledge: AdminArticle[];
    news: AdminArticle[];
  };
}

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-700/80 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cobalt focus:ring-2 focus:ring-cobalt/20 disabled:cursor-not-allowed disabled:opacity-60";
const LABEL_CLASS = "block text-[11px] font-semibold tracking-[0.12em] text-slate-400";
const SECTION_CLASS = "text-[11px] font-semibold uppercase tracking-[0.2em] text-blue-300";

const MESSAGE_CLASS: Record<MessageTone, string> = {
  info: "border-cobalt/30 bg-cobalt/10 text-blue-100",
  success: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
  error: "border-rose-400/25 bg-rose-400/10 text-rose-200",
};

function unquote(raw: string) {
  const value = raw.trim();
  if (
    value.length >= 2 &&
    value[0] === value[value.length - 1] &&
    (value[0] === '"' || value[0] === "'")
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function parseMarkdownDraft(
  text: string,
  fileName: string,
  targetType: TargetType
): GeneratedArticleDraft {
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  let frontmatter = "";
  let content = normalized;

  if (normalized.startsWith("---\n")) {
    const end = normalized.indexOf("\n---\n", 4);
    if (end !== -1) {
      frontmatter = normalized.slice(4, end);
      content = normalized.slice(end + 5).replace(/^\n+/, "");
    }
  }

  const get = (key: string) => {
    const match = frontmatter.match(new RegExp(`^${key}:\\s*(.*)$`, "m"));
    return match ? unquote(match[1]) : "";
  };

  const faqs: { q: string; a: string }[] = [];
  const faqPattern = /^\s*-\s*q:\s*(.+?)\s*\n\s*a:\s*(.+?)\s*$/gm;
  let match: RegExpExecArray | null;
  while ((match = faqPattern.exec(frontmatter)) !== null) {
    faqs.push({ q: unquote(match[1]), a: unquote(match[2]) });
  }

  const fallbackName = (fileName.replace(/\.md$/i, "").trim() || "draft")
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  const contentSnippet = content
    .replace(/[#>*`_\-[\]()!]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);

  return {
    title: get("title") || fallbackName || "未命名草稿",
    slug: get("slug") || fallbackName || `draft-${Date.now()}`,
    category: get("category") || (targetType === "knowledge" ? "起号与风控" : "算法动态"),
    date: get("date") || undefined,
    summary: get("summary") || contentSnippet || "从本地 Markdown 文件导入",
    readTime: get("readTime") || "4 分钟",
    content,
    datougeTake: get("datougeTake") || "",
    faqs,
    imagePrompt: "",
    coverImage: get("coverImage") || undefined,
  };
}

function KeyStatusCard({
  icon,
  title,
  envName,
  state,
  model,
  missingHint,
}: {
  icon: ReactNode;
  title: string;
  envName: string;
  state: KeyState;
  model?: string;
  missingHint: string;
}) {
  const stateMeta: Record<KeyState, { badge: string; badgeClass: string; boxClass: string; text: string }> = {
    loading: {
      badge: "检测中",
      badgeClass: "border-slate-500/30 bg-slate-500/10 text-slate-300",
      boxClass: "border-slate-600/60 bg-slate-800/60 text-slate-300",
      text: "正在读取服务端环境变量…",
    },
    ready: {
      badge: "已配置",
      badgeClass: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
      boxClass: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
      text: `${model || "模型"} 已就绪，可直接调用`,
    },
    missing: {
      badge: "未配置",
      badgeClass: "border-amber-400/25 bg-amber-400/10 text-amber-300",
      boxClass: "border-amber-400/20 bg-amber-400/10 text-amber-300",
      text: `未配置，${missingHint}`,
    },
    error: {
      badge: "未知",
      badgeClass: "border-rose-400/25 bg-rose-400/10 text-rose-300",
      boxClass: "border-rose-400/20 bg-rose-400/10 text-rose-300",
      text: "状态读取失败，请刷新页面重试",
    },
  };
  const meta = stateMeta[state];

  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-700/60 bg-slate-950/35 p-4">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.boxClass}`}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-white">{title}</span>
            <span className="font-mono text-[10px] text-slate-500">{envName}</span>
          </div>
          <p
            className={`mt-1 text-[11px] leading-5 ${
              state === "missing" ? "text-amber-200/80" : "text-slate-400"
            }`}
          >
            {meta.text}
          </p>
        </div>
      </div>
      <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${meta.badgeClass}`}>
        {meta.badge}
      </span>
    </div>
  );
}

export default function AdminPage() {
  const [loginPassword, setLoginPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [targetType, setTargetType] = useState<TargetType>("knowledge");
  const [sourceUrl, setSourceUrl] = useState("");
  const [rawText, setRawText] = useState("");
  const [withImage, setWithImage] = useState(true);
  const [loading, setLoading] = useState(false);
  const [fetchingNews, setFetchingNews] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [msg, setMsg] = useState("");
  const [msgTone, setMsgTone] = useState<MessageTone>("info");
  const [draft, setDraft] = useState<GeneratedArticleDraft | null>(null);
  const [keyStatus, setKeyStatus] = useState<KeyStatusResponse | null>(null);
  const [keyStatusError, setKeyStatusError] = useState(false);
  const [articles, setArticles] = useState<Record<TargetType, AdminArticle[]>>({
    knowledge: [],
    news: [],
  });
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [articlesError, setArticlesError] = useState("");
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [generatingCoverKey, setGeneratingCoverKey] = useState<string | null>(null);
  const [generatingAllCovers, setGeneratingAllCovers] = useState(false);
  const [coverStyle, setCoverStyle] = useState<CoverStyleId>(DEFAULT_COVER_STYLE_ID);
  const [customCoverStyle, setCustomCoverStyle] = useState("");

  const showMessage = (text: string, tone: MessageTone = "info") => {
    setMsg(text);
    setMsgTone(tone);
  };

  const adminFetch = async (input: string, init?: RequestInit) => {
    const res = await fetch(input, init);
    if (res.status === 401) {
      setAuthenticated(false);
      setDraft(null);
      throw new Error("登录已过期，请重新输入后台密码");
    }
    return res;
  };

  const loadKeyStatus = async () => {
    try {
      const res = await adminFetch("/api/admin/status", { cache: "no-store" });
      const data = (await res.json()) as KeyStatusResponse;
      if (!res.ok) throw new Error("状态读取失败");
      setKeyStatus(data);
      setKeyStatusError(false);
      if (!data.image.configured) setWithImage(false);
    } catch {
      setKeyStatusError(true);
    }
  };

  const loadArticles = async () => {
    setArticlesLoading(true);
    setArticlesError("");
    try {
      const res = await adminFetch("/api/admin/articles", { cache: "no-store" });
      const data = (await res.json()) as ArticlesResponse;
      if (!res.ok) throw new Error("文章列表加载失败");
      setArticles({
        knowledge: Array.isArray(data.articles?.knowledge) ? data.articles.knowledge : [],
        news: Array.isArray(data.articles?.news) ? data.articles.news : [],
      });
    } catch (e: unknown) {
      setArticlesError(e instanceof Error ? e.message : "文章列表加载失败");
    } finally {
      setArticlesLoading(false);
    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/admin/auth", { cache: "no-store" });
        const data = await res.json();
        if (data.authenticated) {
          setAuthenticated(true);
          void loadKeyStatus();
          void loadArticles();
        } else {
          setAuthenticated(false);
        }
      } catch {
        setAuthenticated(false);
      }
    };
    void checkAuth();
  }, []);

  useEffect(() => {
    try {
      const savedStyle = window.localStorage.getItem("xueins-cover-style-v2");
      if (isCoverStyleId(savedStyle)) setCoverStyle(savedStyle);
      const savedCustomStyle = window.localStorage.getItem("xueins-cover-custom-style");
      if (savedCustomStyle) setCustomCoverStyle(savedCustomStyle);
    } catch {
      // localStorage 不可用时使用默认风格。
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginPassword.trim()) {
      showMessage("请输入后台管理密码。", "error");
      return;
    }
    setLoggingIn(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "登录失败");
      setLoginPassword("");
      setAuthenticated(true);
      await Promise.all([loadKeyStatus(), loadArticles()]);
    } catch (e: unknown) {
      showMessage(e instanceof Error ? e.message : "登录失败", "error");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
    } catch {
      // Clearing local UI state below is still the safest visible result.
    }
    setAuthenticated(false);
    setLoginPassword("");
    setDraft(null);
    setKeyStatus(null);
    setKeyStatusError(false);
    setArticles({ knowledge: [], news: [] });
    setMsg("");
  };

  const llmState: KeyState = keyStatusError
    ? "error"
    : keyStatus
    ? keyStatus.llm.configured
      ? "ready"
      : "missing"
    : "loading";
  const imageState: KeyState = keyStatusError
    ? "error"
    : keyStatus
    ? keyStatus.image.configured
      ? "ready"
      : "missing"
    : "loading";
  const imageUnavailable = keyStatus !== null && !keyStatus.image.configured;
  const llmUnavailable = keyStatus !== null && !keyStatus.llm.configured;
  const imageReady = keyStatus?.image.configured === true;
  const missingCoverArticles = (["knowledge", "news"] as const).flatMap((type) =>
    articles[type]
      .filter((article) => !article.coverImage)
      .map((article) => ({ type, article }))
  );

  const handleAutoFetchNews = async () => {
    if (
      withImage &&
      coverStyle === CUSTOM_COVER_STYLE_ID &&
      !customCoverStyle.trim()
    ) {
      showMessage("请先填写自定义封面风格描述。", "error");
      return;
    }
    setFetchingNews(true);
    setMsg("");
    try {
      const res = await adminFetch("/api/admin/fetch-news", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxCount: 2,
          withImage,
          styleId: coverStyle,
          customStyle: customCoverStyle.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "自动抓取失败");
      const scanned = Number(data.scanned || 0);
      const publishedCount = Number(data.publishedCount || 0);
      showMessage(
        `海外热点扫描完成（匹配 ${scanned} 条），已发布 ${publishedCount} 篇资讯到 /news。`,
        "success"
      );
      await loadArticles();
    } catch (e: unknown) {
      showMessage(e instanceof Error ? e.message : "自动抓取失败", "error");
    } finally {
      setFetchingNews(false);
    }
  };

  const handleGenerate = async () => {
    if (
      withImage &&
      coverStyle === CUSTOM_COVER_STYLE_ID &&
      !customCoverStyle.trim()
    ) {
      showMessage("请先填写自定义封面风格描述。", "error");
      return;
    }
    setLoading(true);
    setMsg("");
    try {
      const res = await adminFetch("/api/admin/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceUrl,
          rawText,
          targetType,
          withImage,
          styleId: coverStyle,
          customStyle: customCoverStyle.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "生成失败");
      setDraft(data.draft);
      if (data.coverError) {
        showMessage(
          `草稿已生成，但封面生成失败：${data.coverError}`,
          "error"
        );
      } else {
        showMessage("已重构为 SEO / GEO 友好草稿，请预览微调后点击发布。", "success");
      }
    } catch (e: unknown) {
      showMessage(e instanceof Error ? e.message : "生成失败", "error");
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!draft) return;
    setPublishing(true);
    setMsg("");
    try {
      const res = await adminFetch("/api/admin/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          ...draft,
          sourceNote: sourceUrl ? "整理自公开行业信源 · 大头哥实战重构" : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "发布失败");
      showMessage(`发布成功！文章地址：${data.url}`, "success");
      await loadArticles();
    } catch (e: unknown) {
      showMessage(e instanceof Error ? e.message : "发布失败", "error");
    } finally {
      setPublishing(false);
    }
  };

  const handleMdUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      if (!text.trim()) throw new Error("文件内容为空");
      const nextDraft = parseMarkdownDraft(text, file.name, targetType);
      setDraft(nextDraft);
      showMessage(
        `已载入本地 Markdown 文件：${file.name}，已自动解析标题、摘要、分类等 frontmatter 字段。`,
        "info"
      );
    } catch (err: unknown) {
      showMessage(err instanceof Error ? err.message : "Markdown 文件读取失败", "error");
    }
  };

  const handleDelete = async (type: TargetType, article: AdminArticle) => {
    const confirmed = window.confirm(`确认删除「${article.title}」？删除后将无法从前台访问。`);
    if (!confirmed) return;
    setDeletingKey(`${type}:${article.slug}`);
    setMsg("");
    try {
      const res = await adminFetch("/api/admin/articles", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType: type, slug: article.slug }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "删除失败");
      showMessage(`已删除${type === "knowledge" ? "知识库" : "新闻"}文章「${article.title}」。`, "success");
      await loadArticles();
    } catch (e: unknown) {
      showMessage(e instanceof Error ? e.message : "删除失败", "error");
    } finally {
      setDeletingKey(null);
    }
  };

  const requestCover = async (
    type: TargetType,
    article: AdminArticle,
    styleId: CoverStyleId = coverStyle,
    customStyle: string = customCoverStyle
  ) => {
    const res = await adminFetch("/api/admin/covers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: type,
        slug: article.slug,
        styleId,
        customStyle,
      }),
    });
    const raw = await res.text();
    let data: { error?: string } = {};
    try {
      data = JSON.parse(raw) as { error?: string };
    } catch {
      data = {};
    }
    if (!res.ok) {
      throw new Error(
        data.error || `封面生成失败（HTTP ${res.status}）${raw ? `：${raw.slice(0, 120)}` : ""}`
      );
    }
  };

  const handleGenerateCover = async (type: TargetType, article: AdminArticle) => {
    if (!imageReady) {
      showMessage("请先配置 IMAGE_API_KEY 后再生成封面。", "error");
      return;
    }
    if (coverStyle === CUSTOM_COVER_STYLE_ID && !customCoverStyle.trim()) {
      showMessage("请先填写自定义封面风格描述。", "error");
      return;
    }
    const key = `${type}:${article.slug}`;
    setGeneratingCoverKey(key);
    setMsg("");
    try {
      await requestCover(type, article);
      showMessage(`已为「${article.title}」生成封面。`, "success");
      await loadArticles();
    } catch (e: unknown) {
      showMessage(e instanceof Error ? e.message : "封面生成失败", "error");
    } finally {
      setGeneratingCoverKey(null);
    }
  };

  const handleGenerateAllCovers = async () => {
    if (!imageReady) {
      showMessage("请先配置 IMAGE_API_KEY 后再生成封面。", "error");
      return;
    }
    if (missingCoverArticles.length === 0) {
      showMessage("所有文章都已经有封面了。", "info");
      return;
    }
    if (coverStyle === CUSTOM_COVER_STYLE_ID && !customCoverStyle.trim()) {
      showMessage("请先填写自定义封面风格描述。", "error");
      return;
    }

    const pending = [...missingCoverArticles];
    const styleId = coverStyle;
    const customStyle = customCoverStyle.trim();
    setGeneratingAllCovers(true);
    setMsg("");
    let succeeded = 0;
    const failed: string[] = [];
    try {
      for (let i = 0; i < pending.length; i += 1) {
        const { type, article } = pending[i];
        setMsgTone("info");
        setMsg(`正在生成封面 ${i + 1}/${pending.length}：${article.title}`);
        try {
          await requestCover(type, article, styleId, customStyle);
          succeeded += 1;
        } catch (e: unknown) {
          const message = e instanceof Error ? e.message : "封面生成失败";
          if (message.includes("登录已过期")) throw e;
          failed.push(article.title);
        }
      }
      await loadArticles();
      if (failed.length > 0) {
        showMessage(
          `已完成 ${succeeded}/${pending.length} 篇，失败 ${failed.length} 篇：${failed.slice(0, 3).join("、")}${failed.length > 3 ? "…" : ""}`,
          "error"
        );
      } else {
        showMessage(`已为 ${succeeded} 篇文章生成封面。`, "success");
      }
    } catch (e: unknown) {
      showMessage(e instanceof Error ? e.message : "批量生成封面失败", "error");
    } finally {
      setGeneratingAllCovers(false);
    }
  };

  if (authenticated === null) {
    return (
      <div className="relative isolate min-h-screen overflow-hidden bg-obsidian py-10 text-white sm:py-14">
        <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6">
          <p className="text-sm text-slate-400">正在检查后台登录状态…</p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="relative isolate min-h-screen overflow-hidden bg-obsidian py-10 text-white sm:py-14">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="hero-cobalt-glow absolute inset-0 opacity-70" />
          <div className="hero-perspective-grid opacity-70" />
        </div>
        <div className="relative z-10 mx-auto max-w-2xl px-4 sm:px-6">
          <span className={SECTION_CLASS}>Content Studio</span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            内容后台登录
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            请输入后台管理密码，登录后才能查看和修改内容。
          </p>
          <form
            onSubmit={handleLogin}
            className="mt-6 space-y-4 rounded-2xl border border-slate-700/70 bg-[#111925] p-5 sm:p-7"
          >
            <div>
              <label className={LABEL_CLASS} htmlFor="admin-login-password">
                后台管理密码
              </label>
              <input
                id="admin-login-password"
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="请输入后台管理密码"
                className={`mt-1.5 ${INPUT_CLASS}`}
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="inline-flex w-full items-center justify-center rounded-xl bg-cobalt px-6 py-2.5 text-sm font-semibold text-white shadow-[0_16px_38px_-20px_rgba(30,78,216,0.95)] transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loggingIn ? "正在验证..." : "进入内容后台"}
            </button>
            {msg && (
              <div
                role="alert"
                className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-6 ${MESSAGE_CLASS[msgTone]}`}
              >
                <AlertTriangle className="mt-1 h-4 w-4 shrink-0" strokeWidth={1.8} />
                <span>{msg}</span>
              </div>
            )}
            <Link
              href="/"
              className="block text-center text-xs font-medium text-slate-400 transition hover:text-white"
            >
              返回网站首页
            </Link>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-obsidian py-10 text-white sm:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[540px] overflow-hidden">
        <div className="hero-cobalt-glow absolute inset-0 opacity-70" />
        <div className="hero-perspective-grid opacity-70" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className={SECTION_CLASS}>Content Studio</span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              内容发布与 AI 洗稿生图后台
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              自动抓取海外 INS 热门新闻、链接 / 素材 AI 重构与生图，以及本地 .md 文件发布与文章管理。
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 lg:items-end">
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="rounded-lg border border-slate-700 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                退出登录
              </button>
              <button
                type="button"
                disabled={fetchingNews || llmUnavailable}
                onClick={handleAutoFetchNews}
                title={llmUnavailable ? "请先配置 LLM_API_KEY" : undefined}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cobalt px-5 py-2.5 text-xs font-semibold text-white shadow-[0_18px_40px_-20px_rgba(30,78,216,0.95)] transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${fetchingNews ? "animate-spin" : ""}`} strokeWidth={2} />
                {fetchingNews ? "正在扫描海外热点并洗稿…" : "一键抓取海外热门 INS 新闻"}
              </button>
            </div>
            <span className="text-[11px] text-slate-500">发布后写入 content/ 并立即刷新前台列表</span>
          </div>
        </header>

        {msg && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs leading-6 ${MESSAGE_CLASS[msgTone]}`}
          >
            {msgTone === "error" ? (
              <AlertTriangle className="mt-1 h-4 w-4 shrink-0" strokeWidth={1.8} />
            ) : msgTone === "success" ? (
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0" strokeWidth={1.8} />
            ) : (
              <Sparkles className="mt-1 h-4 w-4 shrink-0" strokeWidth={1.8} />
            )}
            <span>{msg}</span>
          </div>
        )}

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-200">API 能力状态</h2>
            <span className="text-[11px] text-slate-500">修改 .env 后需重启服务生效</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <KeyStatusCard
              icon={<Sparkles className="h-4 w-4" strokeWidth={1.8} />}
              title="AI 洗稿"
              envName="LLM_API_KEY"
              state={llmState}
              model={keyStatus?.llm.model}
              missingHint="未配置时无法生成 AI 草稿"
            />
            <KeyStatusCard
              icon={<ImageIcon className="h-4 w-4" strokeWidth={1.8} />}
              title="封面生图"
              envName="IMAGE_API_KEY"
              state={imageState}
              model={keyStatus?.image.model}
              missingHint="此次不会生成封面图"
            />
          </div>
        </section>

        <section className="workbench-card workbench-card--dark rounded-2xl border border-slate-700/70 bg-[#111925] p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-700/50 pb-4">
            <div>
              <span className={SECTION_CLASS}>01 / Compose</span>
              <h2 className="mt-2 text-lg font-bold text-white">内容导入与 AI 创作</h2>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-slate-400">
              支持 .md 导入
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS} htmlFor="admin-target">
                发布目标栏目
              </label>
              <select
                id="admin-target"
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as TargetType)}
                className={`mt-1.5 appearance-none ${INPUT_CLASS}`}
              >
                <option value="knowledge">实战知识库 (/knowledge)</option>
                <option value="news">INS 行业新闻 (/news)</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="admin-md-file">
                或直接导入 .md 文件
              </label>
              <input
                id="admin-md-file"
                type="file"
                accept=".md,text/markdown"
                onChange={handleMdUpload}
                className="mt-1.5 block w-full cursor-pointer rounded-xl border border-slate-700/80 bg-slate-950/60 text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-cobalt/20 file:px-3 file:py-2.5 file:text-xs file:font-semibold file:text-blue-200 hover:file:bg-cobalt/30"
              />
            </div>
          </div>

          <div className="mt-6 rounded-[1.25rem] border border-slate-700/60 bg-slate-950/35 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Sparkles className="h-4 w-4 text-blue-300" strokeWidth={1.8} />
                  AI 链接抓取 / 素材强制打乱重构
                </div>
                <p className="mt-1 text-[11px] leading-5 text-slate-500">
                  未配置 API Key 时无法生成 AI 草稿，可先使用本地 .md 导入；配置后启用真实 AI 洗稿与封面生图。
                </p>
              </div>
              {llmState === "missing" && (
                <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-[10px] font-semibold text-amber-300">
                  AI 未配置
                </span>
              )}
            </div>

            <div className="mt-4 space-y-3">
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="粘贴外部文章链接（如 https://...），后端将自动抓取正文并打乱重写"
                className={INPUT_CLASS}
              />
              <textarea
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="或者直接粘贴原始文字素材 / 核心观点..."
                className={INPUT_CLASS}
              />
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="generate-cover-style" className={LABEL_CLASS}>
                  洗稿封面风格
                </label>
                <select
                  id="generate-cover-style"
                  value={coverStyle}
                  disabled={loading}
                  onChange={(e) => {
                    const nextStyle = e.target.value;
                    if (!isCoverStyleId(nextStyle)) return;
                    setCoverStyle(nextStyle);
                    try {
                      window.localStorage.setItem("xueins-cover-style-v2", nextStyle);
                    } catch {
                      // localStorage 不可用时忽略。
                    }
                  }}
                  className={`mt-1.5 appearance-none ${INPUT_CLASS}`}
                >
                  {COVER_STYLE_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                  <option value={CUSTOM_COVER_STYLE_ID}>自定义风格描述</option>
                </select>
              </div>
              {coverStyle === CUSTOM_COVER_STYLE_ID && (
                <div>
                  <label htmlFor="generate-cover-custom-style" className={LABEL_CLASS}>
                    自定义风格描述
                  </label>
                  <input
                    id="generate-cover-custom-style"
                    value={customCoverStyle}
                    disabled={loading}
                    maxLength={300}
                    onChange={(e) => {
                      const value = e.target.value;
                      setCustomCoverStyle(value);
                      try {
                        window.localStorage.setItem(
                          "xueins-cover-custom-style",
                          value
                        );
                      } catch {
                        // localStorage 不可用时忽略。
                      }
                    }}
                    placeholder="例如：暖色调工业风，真实工厂与金属材质，自然光，高端商业摄影"
                    className={`mt-1.5 ${INPUT_CLASS}`}
                  />
                </div>
              )}
            </div>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">
              默认参考风会生成 16:9 横版并带精简中文关键词；其余风格为方形无字。此处的风格也与下方文章换封面共用。
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={withImage}
                    disabled={imageUnavailable}
                    onChange={(e) => setWithImage(e.target.checked)}
                    className="h-4 w-4 accent-cobalt disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  同时生成封面配图（使用上方所选封面风格）
                </label>
                {keyStatus?.image.configured === false && (
                  <p className="mt-1 text-[11px] text-amber-300/80">
                    IMAGE_API_KEY 未配置，已自动关闭生图
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={loading || llmUnavailable}
                onClick={handleGenerate}
                title={llmUnavailable ? "请先配置 LLM_API_KEY" : undefined}
                className="inline-flex items-center gap-2 rounded-xl bg-cobalt px-6 py-2.5 text-sm font-semibold text-white shadow-[0_16px_38px_-20px_rgba(30,78,216,0.95)] transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" strokeWidth={1.8} />
                {loading ? "正在抓取并打乱重构..." : "一键 AI 洗稿 + 生图"}
              </button>
            </div>
          </div>
        </section>

        {draft && (
          <section className="workbench-card workbench-card--dark rounded-2xl border border-cobalt/30 bg-[#111925] p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className={SECTION_CLASS}>02 / Draft</span>
                <h2 className="mt-2 text-lg font-bold text-white">草稿预览与微调</h2>
              </div>
              <button
                type="button"
                disabled={publishing}
                onClick={handlePublish}
                className="inline-flex items-center gap-2 rounded-xl bg-cobalt px-6 py-2.5 text-sm font-semibold text-white shadow-[0_16px_38px_-20px_rgba(30,78,216,0.95)] transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} />
                {publishing ? "发布中..." : "确认发布上线"}
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className={INPUT_CLASS}
                  placeholder="SEO 标题"
                />
                <input
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                  className={`${INPUT_CLASS} font-mono`}
                  placeholder="URL Slug"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  className={INPUT_CLASS}
                  placeholder="分类"
                />
                <input
                  value={draft.readTime}
                  onChange={(e) => setDraft({ ...draft, readTime: e.target.value })}
                  className={INPUT_CLASS}
                  placeholder="阅读时长"
                />
              </div>
              <input
                value={draft.summary}
                onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                className={INPUT_CLASS}
                placeholder="省流摘要"
              />
              {draft.coverImage && (
                <img
                  src={draft.coverImage}
                  alt="AI Cover"
                  className={
                    draft.coverAspect === "16:9"
                      ? "aspect-video w-full max-w-xl rounded-xl border border-slate-700 object-cover"
                      : "max-h-56 rounded-xl border border-slate-700 object-cover"
                  }
                />
              )}
              <textarea
                rows={12}
                value={draft.content}
                onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                className={`${INPUT_CLASS} font-mono text-xs leading-relaxed`}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>将发布到 /{targetType}</span>
              {draft.date && <span>发布日期 {draft.date}</span>}
            </div>
          </section>
        )}

        <section className="workbench-card workbench-card--dark rounded-2xl border border-slate-700/70 bg-[#111925] p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/50 pb-4">
            <div>
              <span className={SECTION_CLASS}>03 / Library</span>
              <h2 className="mt-2 text-lg font-bold text-white">已发布文章列表</h2>
              <p className="mt-1 text-[11px] text-slate-500">
                当前共 {articles.knowledge.length + articles.news.length} 篇文章，可查看、生成封面或删除。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleGenerateAllCovers()}
                disabled={
                  !imageReady ||
                  generatingAllCovers ||
                  articlesLoading ||
                  missingCoverArticles.length === 0
                }
                title={
                  !imageReady
                    ? "请先配置 IMAGE_API_KEY"
                    : missingCoverArticles.length === 0
                    ? "所有文章都已有封面"
                    : undefined
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 transition hover:border-cobalt/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ImageIcon className="h-3.5 w-3.5" strokeWidth={1.8} />
                {generatingAllCovers
                  ? "正在生成..."
                  : `为无封面文章补封面 (${missingCoverArticles.length})`}
              </button>
              <button
                type="button"
                onClick={() => void loadArticles()}
                disabled={articlesLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 transition hover:border-cobalt/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${articlesLoading ? "animate-spin" : ""}`} strokeWidth={1.8} />
                刷新列表
              </button>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-slate-700/50 bg-slate-950/30 p-3.5">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[190px]">
                <label htmlFor="cover-style" className={LABEL_CLASS}>
                  封面风格
                </label>
                <select
                  id="cover-style"
                  value={coverStyle}
                  disabled={generatingAllCovers || generatingCoverKey !== null}
                  onChange={(e) => {
                    const nextStyle = e.target.value;
                    if (!isCoverStyleId(nextStyle)) return;
                    setCoverStyle(nextStyle);
                    try {
                      window.localStorage.setItem("xueins-cover-style-v2", nextStyle);
                    } catch {
                      // localStorage 不可用时忽略。
                    }
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none transition focus:border-cobalt focus:ring-2 focus:ring-cobalt/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-56"
                >
                  {COVER_STYLE_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                  <option value={CUSTOM_COVER_STYLE_ID}>自定义风格描述</option>
                </select>
              </div>
              {coverStyle === CUSTOM_COVER_STYLE_ID && (
                <div className="min-w-[240px] flex-1">
                  <label htmlFor="cover-custom-style" className={LABEL_CLASS}>
                    自定义风格描述
                  </label>
                  <input
                    id="cover-custom-style"
                    value={customCoverStyle}
                    disabled={generatingAllCovers || generatingCoverKey !== null}
                    maxLength={300}
                    onChange={(e) => {
                      const value = e.target.value;
                      setCustomCoverStyle(value);
                      try {
                        window.localStorage.setItem(
                          "xueins-cover-custom-style",
                          value
                        );
                      } catch {
                        // localStorage 不可用时忽略。
                      }
                    }}
                    placeholder="例如：暖色调工业风，真实工厂与金属材质，自然光，高端商业摄影"
                    className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-cobalt focus:ring-2 focus:ring-cobalt/20 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              )}
              <p className="min-w-[220px] flex-1 text-[11px] leading-5 text-slate-500">
                单篇：点击每篇文章右侧的“生成封面 / 换封面”；批量：点击右上角“为无封面文章补封面”。参考风会生成 16:9 横版并只带精简中文关键词；其余风格为方形无字。所有风格都会加入 Instagram 内容属性，并使用渐变相机图标而不直接使用官方 Logo。
              </p>
            </div>
          </div>

          {articlesError && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-xs text-rose-200">
              <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.8} />
              {articlesError}
            </div>
          )}

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {(["knowledge", "news"] as const).map((type) => (
              <div key={type} className="rounded-2xl border border-slate-700/60 bg-slate-950/35 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-white">
                      {type === "knowledge" ? "实战知识库" : "INS 行业新闻"}
                    </h3>
                    <span className="rounded-full bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
                      {articles[type].length}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500">/{type}</span>
                </div>

                <div className="mt-4 space-y-2">
                  {articlesLoading && articles[type].length === 0 && (
                    <p className="rounded-lg border border-dashed border-slate-700/60 p-4 text-xs text-slate-500">
                      正在加载文章列表…
                    </p>
                  )}
                  {!articlesLoading && articles[type].length === 0 && (
                    <p className="rounded-lg border border-dashed border-slate-700/60 p-4 text-xs text-slate-500">
                      暂无已发布文章
                    </p>
                  )}
                  {articles[type].map((article) => {
                    const articleKey = `${type}:${article.slug}`;
                    return (
                      <div
                        key={article.slug}
                        className="rounded-xl border border-slate-700/60 bg-slate-900/35 p-3 transition hover:border-slate-600"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            {article.coverImage && (
                              <img
                                src={article.coverImage}
                                alt=""
                                className="h-12 w-12 shrink-0 rounded-lg border border-slate-700 object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                                <span className="tabular-nums">{article.date}</span>
                                <span>·</span>
                                <span>{article.category}</span>
                              </div>
                              <div className="mt-1 line-clamp-2 text-sm font-medium leading-6 text-slate-100">
                                {article.title}
                              </div>
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={
                                generatingCoverKey === articleKey ||
                                generatingAllCovers ||
                                !imageReady
                              }
                              onClick={() => void handleGenerateCover(type, article)}
                              title={imageReady ? undefined : "请先配置 IMAGE_API_KEY"}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-600/70 bg-slate-950/40 px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-cobalt hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <ImageIcon className="h-3 w-3" strokeWidth={1.8} />
                              {generatingCoverKey === articleKey
                                ? "生成中"
                                : article.coverImage
                                ? "换封面"
                                : "生成封面"}
                            </button>
                            <Link
                              href={`/${type}/${article.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-600/70 bg-slate-950/40 px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-cobalt hover:text-white"
                            >
                              <ExternalLink className="h-3 w-3" strokeWidth={1.8} />
                              查看
                            </Link>
                            <button
                              type="button"
                              disabled={deletingKey === articleKey}
                              onClick={() => void handleDelete(type, article)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-400/20 bg-rose-400/10 px-2.5 py-1.5 text-[11px] text-rose-300 transition hover:border-rose-400/40 hover:bg-rose-400/20 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Trash2 className="h-3 w-3" strokeWidth={1.8} />
                              {deletingKey === articleKey ? "删除中" : "删除"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
