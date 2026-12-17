"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check } from "lucide-react";

interface Chapter {
  id: string;
  label: string;
  kicker: string;
  title: string;
  summary: string;
  points: { lead: string; detail: string }[];
  contrast?: { low: string; high: string };
  checks: { id: string; label: string }[];
}

const CHAPTERS: Chapter[] = [
  {
    id: "positioning",
    label: "起号定位",
    kicker: "01 · POSITIONING",
    title: "先让算法和海外买家，一眼看懂你是谁",
    summary:
      "工厂号不是把官网搬进 IG，而是用一条清晰的业务标签，换到更精准的初始流量。",
    points: [
      {
        lead: "Bio 只留三件事",
        detail: "主营品类、工厂或供应链身份、明确的询盘方式，其余信息放进精选集。",
      },
      {
        lead: "前 9 条内容聚焦同一条产品线",
        detail: "让系统快速打准标签，也让第一次进主页的买家知道你能供什么。",
      },
      {
        lead: "主页做成一页可信的工厂名片",
        detail: "头像、名称与 3 个以上精选集围绕同一个核心品类，不用泛化的公司口号。",
      },
    ],
    checks: [
      { id: "positioning-bio", label: "Bio 已写明主营品类与工厂 / 源头身份" },
      { id: "positioning-content", label: "最近 9 条内容聚焦同一条产品线" },
      { id: "positioning-highlights", label: "主页已设置 3 个以上信任背书精选集" },
    ],
  },
  {
    id: "hook",
    label: "前 3 秒钩子",
    kicker: "02 · HOOK",
    title: "第一帧就给出留下来的理由",
    summary:
      "海外买家的注意力以 1.5 秒计。前 3 秒只说一件事：你解决了什么具体问题。",
    points: [
      {
        lead: "第一帧直接给结果",
        detail: "机器运转、产品测试或使用前后对比，先给视觉结果，再解释你是谁。",
      },
      {
        lead: "一行大字压住画面",
        detail: "把最大痛点或硬指标写成英文大号字幕，让静音刷到的买家也能秒懂。",
      },
      {
        lead: "每 3 秒给一个新信息",
        detail: "切开长镜头与空镜，用动作、字幕或镜头变化推动完播。",
      },
    ],
    contrast: {
      low: "公司大楼航拍 + 渐变 Logo 动画 + 官网白底图轮播",
      high: "第 1 秒给机器运转、承重 / 防水测试或装柜实景",
    },
    checks: [
      { id: "hook-first-frame", label: "开场第一帧没有公司大楼航拍或纯 Logo" },
      { id: "hook-caption", label: "前 3 秒内出现明确的痛点或结果字幕" },
      { id: "hook-motion", label: "开头 1.5 秒内有有效动作或画面变化" },
    ],
  },
  {
    id: "visual",
    label: "画面实拍",
    kicker: "03 · VISUAL",
    title: "真实生产细节，比精修宣传片更有转化力",
    summary:
      "把镜头交给产线、工艺和质检。真实感，就是海外买家最想看到的信任证据。",
    points: [
      {
        lead: "拍过程，不只拍成品",
        detail: "原料、加工、质检、打包、装柜都能成为信任素材，不必等专业摄影棚。",
      },
      {
        lead: "字幕回答买家问题",
        detail: "写清 MOQ、交期、认证、定制能力或测试标准，降低理解与询盘成本。",
      },
      {
        lead: "一条视频只证明一件事",
        detail: "防水就拍到水，承重就上测试，不要把所有卖点塞进同一条视频。",
      },
    ],
    checks: [
      { id: "visual-shots", label: "准备了 3 个以上真实产线或测试镜头" },
      { id: "visual-proof", label: "画面中出现可验证的工艺或质检细节" },
      { id: "visual-metrics", label: "字幕写清了 1 个买家关心的硬指标" },
    ],
  },
  {
    id: "engagement",
    label: "算法互动",
    kicker: "04 · ENGAGEMENT",
    title: "把评论、收藏和转发，设计成内容的一部分",
    summary:
      "自然流不是等来的。一个明确的互动指令，可能决定视频能不能进入下一级测试池。",
    points: [
      {
        lead: "结尾提一个与产品有关的问题",
        detail: "例如 “Which test should we run next?”，比泛泛的 Follow us 更容易获得真实评论。",
      },
      {
        lead: "置顶评论放关键词",
        detail: "用 CATALOG、PRICE 或 SAMPLE 这类单词，承接询盘并统一后续回复。",
      },
      {
        lead: "发布后 30 分钟集中回复",
        detail: "优先回复有采购意图的评论，把算法最看重的早期互动窗口用足。",
      },
    ],
    checks: [
      { id: "engagement-cta", label: "视频结尾有 1 个明确的评论指令" },
      { id: "engagement-pinned", label: "置顶评论已设置关键词与承接话术" },
      { id: "engagement-reply", label: "发布后 30 分钟内集中回复评论" },
    ],
  },
  {
    id: "dm",
    label: "私信转化",
    kicker: "05 · CONVERSION",
    title: "把评论里的意向，接进一条清晰的询盘路径",
    summary:
      "播放量只说明内容被看见。可追踪的私信承接，才会把流量变成真实询盘。",
    points: [
      {
        lead: "关键词触发首条回复",
        detail: "统一用 ManyChat 或人工模板回复，先确认需求，再发目录或报价入口。",
      },
      {
        lead: "第一轮只问关键三件事",
        detail: "国家 / 市场、采购量、交期或定制需求，避免一上来发一长串公司介绍。",
      },
      {
        lead: "给每条询盘记录来源视频",
        detail: "知道哪条内容带来询盘，下一轮拍摄才知道应该复制什么。",
      },
    ],
    checks: [
      { id: "dm-template", label: "已设置统一的关键词触发与首条回复模板" },
      { id: "dm-qualify", label: "首轮私信会确认国家 / 采购量 / 交期中的至少 2 项" },
      { id: "dm-source", label: "每条询盘都记录了来源视频，方便复盘" },
    ],
  },
];

const ALL_CHECK_IDS = CHAPTERS.flatMap((chapter) => chapter.checks.map((item) => item.id));
const TOTAL_CHECKS = ALL_CHECK_IDS.length;
const STORAGE_KEY = "xueins-reels-playbook-v1";

export default function ReelsPlaybook() {
  const [activeId, setActiveId] = useState(CHAPTERS[0].id);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [hydrated, setHydrated] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          const valid: Record<string, boolean> = {};
          for (const id of ALL_CHECK_IDS) {
            if ((parsed as Record<string, unknown>)[id] === true) valid[id] = true;
          }
          setChecked(valid);
        }
      }
    } catch {
      // Local storage can be unavailable in private browsing modes; keep the list usable.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(checked));
    } catch {
      // Ignore storage quota / privacy mode failures.
    }
  }, [checked, hydrated]);

  const active = CHAPTERS.find((chapter) => chapter.id === activeId) || CHAPTERS[0];
  const activeIndex = CHAPTERS.findIndex((chapter) => chapter.id === active.id);
  const completedCount = ALL_CHECK_IDS.filter((id) => checked[id]).length;
  const progress = TOTAL_CHECKS > 0 ? Math.round((completedCount / TOTAL_CHECKS) * 100) : 0;
  const chapterDone = active.checks.filter((item) => checked[item.id]).length;

  const toggleCheck = (id: string, next: boolean) => {
    setChecked((previous) => {
      const updated = { ...previous };
      if (next) updated[id] = true;
      else delete updated[id];
      return updated;
    });
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();

    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % CHAPTERS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + CHAPTERS.length) % CHAPTERS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = CHAPTERS.length - 1;

    setActiveId(CHAPTERS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <section className="bg-velvet py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cobalt">
              <span className="h-px w-6 bg-cobalt/50" />
              Reels Playbook · 5 Chapters
            </span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-obsidian sm:text-3xl">
              Reels 实战指南
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              把一条外贸 Reels 从定位、钩子到询盘，做成一套可复用的 5 章作业手册。
            </p>
            <Link
              href="/tools"
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-blue-700"
            >
              使用免费 Reels 3 秒钩子生成器
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="w-full shrink-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card lg:w-[292px]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-slate-500">账号起号准备度</span>
              <span className="font-mono text-2xl font-semibold tracking-tight text-obsidian tabular-nums">
                {progress}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="账号起号准备度"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200"
            >
              <div
                className="h-full rounded-full bg-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">
              已完成 {completedCount}/{TOTAL_CHECKS} 项 · 进度自动保存在本机
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Reels 实战指南章节"
          className="mt-10 flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-card"
        >
          {CHAPTERS.map((chapter, index) => {
            const selected = chapter.id === active.id;
            return (
              <button
                key={chapter.id}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`reels-tab-${chapter.id}`}
                aria-selected={selected}
                aria-controls="reels-playbook-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveId(chapter.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  selected
                    ? "bg-cobalt text-white shadow-[0_12px_30px_-16px_rgba(30,78,216,0.9)]"
                    : "text-slate-600 hover:bg-white hover:text-obsidian"
                }`}
              >
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    selected ? "text-blue-200" : "text-slate-400"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                {chapter.label}
              </button>
            );
          })}
        </div>

        <div
          id="reels-playbook-panel"
          role="tabpanel"
          aria-labelledby={`reels-tab-${active.id}`}
          className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.32fr)_minmax(300px,0.68fr)]"
        >
          <div
            key={`${active.id}-content`}
            className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-card sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-cobalt">
                {active.kicker}
              </span>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                第 {activeIndex + 1} / {CHAPTERS.length} 章
              </span>
            </div>

            <h3 className="mt-4 text-xl font-bold tracking-tight text-obsidian sm:text-2xl">
              {active.title}
            </h3>
            <p className="mt-3 text-sm leading-7 text-slate-600">{active.summary}</p>

            <ul className="mt-6 space-y-4">
              {active.points.map((point, index) => (
                <li key={point.lead} className="grid grid-cols-[28px_1fr] gap-3">
                  <span className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 font-mono text-[10px] font-semibold text-cobalt tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <div className="text-sm font-semibold leading-6 text-obsidian">{point.lead}</div>
                    <p className="mt-0.5 text-sm leading-6 text-slate-600">{point.detail}</p>
                  </div>
                </li>
              ))}
            </ul>

            {active.contrast && (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200/80 bg-velvet p-4">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                    低效做法
                  </div>
                  <p className="mt-1.5 text-xs leading-6 text-slate-500">{active.contrast.low}</p>
                </div>
                <div className="rounded-2xl border border-blue-100/80 bg-blue-50 p-4">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cobalt">
                    高转化做法
                  </div>
                  <p className="mt-1.5 text-xs leading-6 text-slate-700">{active.contrast.high}</p>
                </div>
              </div>
            )}
          </div>

          <aside
            key={`${active.id}-checks`}
            className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-card sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cobalt">
                  本章自检
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-obsidian">{active.label}</h3>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-slate-500 tabular-nums shadow-sm">
                {chapterDone}/{active.checks.length}
              </span>
            </div>

            <div className="mt-5 space-y-2">
              {active.checks.map((item) => {
                const isChecked = Boolean(checked[item.id]);
                return (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl p-3 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-within:ring-2 focus-within:ring-cobalt/30 ${
                      isChecked
                        ? "bg-white shadow-[0_16px_36px_-28px_rgba(15,23,42,0.35)]"
                        : "hover:bg-white/80"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={isChecked}
                      onChange={(event) => toggleCheck(item.id, event.target.checked)}
                    />
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-lg border transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isChecked
                          ? "border-cobalt bg-cobalt text-white"
                          : "border-slate-300 bg-white text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                    </span>
                    <span
                      className={`text-sm leading-6 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isChecked ? "text-obsidian" : "text-slate-600"
                      }`}
                    >
                      {item.label}
                    </span>
                  </label>
                );
              })}
            </div>

            <p className="mt-5 text-[11px] leading-5 text-slate-400">
              勾选后立即保存到本机，刷新页面不会丢失。
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
