"use client";

import Link from "next/link";
import { useState } from "react";
import DiagnosticWorkbench from "@/components/DiagnosticWorkbench";
import { useToast } from "@/components/ToastProvider";
import { trackEvent } from "@/lib/analytics";

const HOOK_TEMPLATES: Record<string, string[]> = {
  外贸工厂: [
    "Stop overpaying middlemen — here is how our factory tests [Product] before shipping.",
    "POV: You ordered 500 units of [Product] directly from a source factory in China.",
    "Why 80% of [Product] break within 3 months (and how we fixed it on our production line).",
  ],
  跨境电商: [
    "3 things I wish I knew before buying a [Product] online.",
    "Don't buy [Product] until you see this side-by-side durability test.",
    "How this simple [Product] solved my daily [Pain Point] in 10 seconds.",
  ],
  个人IP与服务: [
    "Most beginners waste 3 months on Instagram doing this one mistake...",
    "Here is the exact 3-step checklist we used to break out of 200 views.",
    "Stop chasing viral audio — do this instead if you want real B2B inquiries.",
  ],
};

export default function ToolsPage() {
  const [niche, setNiche] = useState("外贸工厂");
  const [copied, setCopied] = useState<string | null>(null);
  const [productName, setProductName] = useState("");
  const [painPoint, setPainPoint] = useState("");
  const { showToast } = useToast();

  const resolveHook = (template: string) =>
    template
      .split("[Product]")
      .join(productName.trim() || "[Product]")
      .split("[Pain Point]")
      .join(painPoint.trim() || "[Pain Point]");

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(null), 1800);
      showToast("已复制到剪贴板", "success");
      trackEvent("hook_copy", { category: "tool", label: niche });
    } catch {
      showToast("复制失败，请手动选择文案复制", "error");
    }
  };

  return (
    <div className="bg-velvet py-16 sm:py-20">
      <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cobalt">
            <span className="h-px w-6 bg-cobalt/50" />
            Diagnostics
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-obsidian">诊断工具台</h1>
          <p className="mt-2 text-sm text-slate-600">
            跨境网络环境合规评估、IG 账号深度诊断与免费 Reels 黄金 3 秒钩子生成器。
          </p>
        </div>

        <DiagnosticWorkbench />

        {/* Free Reels 3-Second Hook Generator */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-cobalt">
                完全免费 · 不限次数
              </span>
              <h2 className="mt-2 text-xl font-bold text-obsidian">Reels 黄金 3 秒开头钩子生成器</h2>
            </div>
            <div className="flex gap-2">
              {Object.keys(HOOK_TEMPLATES).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setNiche(k)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    niche === k
                      ? "bg-cobalt text-white"
                      : "border border-slate-200 bg-velvet text-slate-700 hover:border-cobalt"
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-3 rounded-xl border border-slate-200/80 bg-velvet p-4 sm:grid-cols-2">
            <label className="block">
              <span className="block text-xs font-semibold text-obsidian">
                你的产品英文名（替换 [Product]）
              </span>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder="例如：silicone kitchen mat"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-obsidian outline-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] placeholder:text-slate-400 focus:border-cobalt"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-obsidian">
                核心痛点英文（替换 [Pain Point]）
              </span>
              <input
                type="text"
                value={painPoint}
                onChange={(e) => setPainPoint(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder="例如：stubborn oil stains"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-obsidian outline-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] placeholder:text-slate-400 focus:border-cobalt"
              />
            </label>
            <p className="text-[11px] leading-5 text-slate-500 sm:col-span-2">
              两个输入都是可选项；留空时保留 [Product] 和 [Pain Point] 占位符。输入内容会实时替换下方钩子。
            </p>
          </div>

          <div className="mt-6 space-y-3">
            {HOOK_TEMPLATES[niche].map((hook) => {
              const resolvedHook = resolveHook(hook);
              return (
                <div
                  key={hook}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-velvet p-4 sm:flex-row sm:items-center"
                >
                  <p className="font-mono text-xs leading-relaxed text-obsidian sm:text-sm">
                    {resolvedHook}
                  </p>
                  <button
                    type="button"
                    onClick={() => copyText(resolvedHook)}
                    className="shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-obsidian transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-cobalt hover:text-cobalt"
                  >
                    {copied === resolvedHook ? "已复制" : "一键复制"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Subtle Deep Entry to Appeal Page */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-white px-5 py-4 text-xs text-slate-600 shadow-card">
          <span>账号已遇到 180 天暂停、停用、被盗或 BM 受限等异常情况？</span>
          <Link href="/support/appeal" className="font-semibold text-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-blue-700">
            查看账号异常申诉与救援支持 →
          </Link>
        </div>
      </div>
    </div>
  );
}
