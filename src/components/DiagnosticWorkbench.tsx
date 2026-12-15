"use client";

import { useEffect, useRef, useState } from "react";
import { ScanSearch } from "lucide-react";
import type { IpAssessmentResult } from "@/lib/ip";
import type { IgDiagnosisResult } from "@/lib/ai";
import AuthModal from "./AuthModal";
import ScoreGauge from "./ScoreGauge";

type Mode = "ip" | "ig";

const SCAN_DURATION_MS = 650;
const SCAN_COMPLETION_HOLD_MS = 120;

const SCAN_MESSAGES: Record<Mode, string[]> = {
  ip: [
    "正在解析出口 IP 指纹…",
    "正在交叉比对代理与机房特征…",
    "正在核验风控与 DNSBL 记录…",
    "正在生成综合纯净度结论…",
  ],
  ig: [
    "正在读取账号基础信号…",
    "正在分析内容与流量结构…",
    "正在计算优化优先级…",
    "正在整理深度诊断报告…",
  ],
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const GRADE_BADGE_CLASS: Record<
  IpAssessmentResult["grade"],
  { dark: string; light: string }
> = {
  "优质可用": {
    dark: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
    light: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  "谨慎观察": {
    dark: "border-amber-400/25 bg-amber-400/10 text-amber-300",
    light: "border-amber-200 bg-amber-50 text-amber-700",
  },
  "高危慎用": {
    dark: "border-rose-400/25 bg-rose-400/10 text-rose-300",
    light: "border-rose-200 bg-rose-50 text-rose-700",
  },
};

function ScanStatus({
  progress,
  message,
  darkHero,
}: {
  progress: number;
  message: string;
  darkHero: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`mt-4 rounded-xl border p-4 ${
        darkHero
          ? "border-cobalt/25 bg-cobalt/[0.08] text-slate-200"
          : "border-cobalt/15 bg-blue-50/70 text-slate-700"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 text-xs font-medium">
          <ScanSearch
            className={`h-4 w-4 shrink-0 animate-pulse ${
              darkHero ? "text-blue-300" : "text-cobalt"
            }`}
            strokeWidth={1.8}
          />
          <span className="truncate">{message}</span>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-slate-400">
          {Math.round(progress)}%
        </span>
      </div>
      <div
        className={`mt-3 h-1 overflow-hidden rounded-full ${
          darkHero ? "bg-slate-700/55" : "bg-cobalt/10"
        }`}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-cobalt via-blue-500 to-sky-400 transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

export default function DiagnosticWorkbench({ darkHero = false }: { darkHero?: boolean }) {
  const [mode, setMode] = useState<Mode>("ip");
  const [ipInput, setIpInput] = useState("");
  const [igHandle, setIgHandle] = useState("");
  const [igViews, setIgViews] = useState("220");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ipResult, setIpResult] = useState<IpAssessmentResult | null>(null);
  const [igResult, setIgResult] = useState<IgDiagnosisResult | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [scanTarget, setScanTarget] = useState<Mode | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanMessage, setScanMessage] = useState("");
  const scanTimerRef = useRef<number | null>(null);
  const scanStartedAtRef = useRef(0);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current !== null) {
        window.clearInterval(scanTimerRef.current);
      }
    };
  }, []);

  const switchMode = (next: Mode) => {
    if (loading) return;
    setMode(next);
    setError("");
  };

  const startScan = (target: Mode) => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
    }

    const startedAt = Date.now();
    scanStartedAtRef.current = startedAt;
    const messages = SCAN_MESSAGES[target];
    setScanTarget(target);
    setScanProgress(4);
    setScanMessage(messages[0]);

    scanTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const messageIndex = Math.min(
        messages.length - 1,
        Math.floor((elapsed / SCAN_DURATION_MS) * messages.length)
      );
      const reached = Math.min(92, Math.round(6 + (elapsed / SCAN_DURATION_MS) * 86));
      setScanMessage(messages[messageIndex]);
      setScanProgress((current) => Math.max(current, reached));
    }, 50);
  };

  const finishScan = async () => {
    const remaining = Math.max(0, SCAN_DURATION_MS - (Date.now() - scanStartedAtRef.current));
    if (remaining > 0) await wait(remaining);
    setScanProgress(100);
    await wait(SCAN_COMPLETION_HOLD_MS);
  };

  const stopScan = () => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    setScanTarget(null);
    setScanProgress(0);
    setScanMessage("");
  };

  const runIpCheck = async (target?: string) => {
    if (loading) return;
    const val = (target ?? ipInput).trim();
    if (!val) {
      setError("请输入要评估的 IP 地址");
      return;
    }
    setIpInput(val);
    setLoading(true);
    setError("");
    setIpResult(null);
    startScan("ip");
    try {
      const res = await fetch("/api/diagnose/ip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip: val }),
      });
      const data = await res.json();
      if (res.status === 429 && data.code === "QUOTA_EXCEEDED") {
        await finishScan();
        setAuthModalOpen(true);
        return;
      }
      if (!res.ok) throw new Error(data.error || "检测失败");
      await finishScan();
      setIpResult(data);
      window.dispatchEvent(new Event("xueins-quota-change"));
    } catch (e: unknown) {
      await finishScan();
      setError(e instanceof Error ? e.message : "检测失败");
    } finally {
      stopScan();
      setLoading(false);
    }
  };

  const runIgCheck = async (targetHandle?: string, views?: string) => {
    if (loading) return;
    const val = (targetHandle ?? igHandle).trim();
    if (!val) {
      setError("请输入 Instagram 账号句柄（如 @your_factory_ig）");
      return;
    }
    setIgHandle(val);
    if (views) setIgViews(views);
    setLoading(true);
    setError("");
    setIgResult(null);
    startScan("ig");
    try {
      const res = await fetch("/api/diagnose/ig", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle: val, avgViews: views ?? igViews }),
      });
      const data = await res.json();
      if (res.status === 429 && data.code === "QUOTA_EXCEEDED") {
        await finishScan();
        setAuthModalOpen(true);
        return;
      }
      if (!res.ok) throw new Error(data.error || "诊断失败");
      await finishScan();
      setIgResult(data);
      window.dispatchEvent(new Event("xueins-quota-change"));
    } catch (e: unknown) {
      await finishScan();
      setError(e instanceof Error ? e.message : "诊断失败");
    } finally {
      stopScan();
      setLoading(false);
    }
  };

  const inputClass = `rounded-xl border px-4 py-3 font-mono text-sm outline-none transition focus:border-cobalt disabled:cursor-not-allowed disabled:opacity-60 ${
    darkHero
      ? "border-slate-700 bg-obsidian text-white placeholder:text-slate-500"
      : "border-slate-300 bg-velvet text-obsidian"
  }`;

  const quickButtonClass = `rounded-md border border-slate-600/40 px-2.5 py-1 transition hover:border-cobalt disabled:cursor-not-allowed disabled:opacity-50 ${
    darkHero ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-cobalt"
  }`;

  const resultShellClass = darkHero
    ? "border-slate-700/50 bg-slate-900/55 text-white shadow-[0_30px_70px_-48px_rgba(0,0,0,0.8)]"
    : "border-slate-200 bg-[#F6F7F9] text-[#0D1117]";
  const metricCardClass = darkHero
    ? "border-slate-700/40 bg-slate-950/40 hover:border-slate-600/60"
    : "border-slate-200 bg-white shadow-sm hover:border-slate-300";
  const metricLabelClass = darkHero ? "text-slate-400" : "text-slate-500";
  const metricNoteClass = darkHero ? "text-slate-400" : "text-slate-500";
  const metricValueClass = darkHero ? "text-slate-200" : "text-[#0D1117]";
  const sourceTagClass = darkHero
    ? "bg-slate-800 text-slate-300 ring-1 ring-white/[0.03]"
    : "border border-slate-200 bg-white text-slate-700";
  const disclaimerClass = darkHero ? "text-slate-400" : "text-slate-500";
  const suggestionBoxClass = darkHero
    ? "border border-cobalt/30 bg-cobalt/10"
    : "border-l-4 border-[#1E4ED8] bg-blue-50/90 text-[#0D1117]";
  const suggestionTitleClass = darkHero ? "text-blue-300" : "text-[#1E4ED8]";
  const suggestionTextClass = darkHero ? "text-slate-200" : "text-[#0D1117]";

  return (
    <div
      aria-busy={loading}
      className={`workbench-card relative rounded-2xl border p-5 sm:p-7 ${
        darkHero
          ? "workbench-card--dark border-slate-700/70 bg-[#111925] text-white"
          : "border-slate-200/80 bg-white text-obsidian"
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${
          darkHero ? "border-slate-700/40" : "border-slate-200/80"
        }`}
      >
        <div
          className={`inline-flex rounded-xl p-1 ${
            darkHero ? "bg-slate-900/65 ring-1 ring-white/[0.04]" : "bg-slate-100"
          }`}
        >
          <button
            type="button"
            disabled={loading}
            onClick={() => switchMode("ip")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all disabled:cursor-not-allowed ${
              mode === "ip"
                ? "bg-cobalt text-white shadow-[0_8px_20px_-12px_rgba(30,78,216,0.9)]"
                : darkHero
                ? "text-slate-300 hover:text-white"
                : "text-slate-600 hover:text-obsidian"
            }`}
          >
            跨境网络环境合规评估
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => switchMode("ig")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all disabled:cursor-not-allowed ${
              mode === "ig"
                ? "bg-cobalt text-white shadow-[0_8px_20px_-12px_rgba(30,78,216,0.9)]"
                : darkHero
                ? "text-slate-300 hover:text-white"
                : "text-slate-600 hover:text-obsidian"
            }`}
          >
            IG 账号深度诊断与优化
          </button>
        </div>
        <span className={`text-xs ${darkHero ? "text-slate-400" : "text-slate-500"}`}>
          未登录每 IP 每日 5 次免费 · 登录后解锁继续检测
        </span>
      </div>

      {mode === "ip" && (
        <div className="mt-5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={ipInput}
              disabled={loading}
              onChange={(e) => setIpInput(e.target.value)}
              placeholder="输入海外节点 IP 地址，例如：73.162.44.18"
              className={`flex-1 ${inputClass}`}
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => runIpCheck()}
              className="rounded-xl bg-cobalt px-6 py-3 text-sm font-semibold text-white shadow-[0_16px_38px_-20px_rgba(30,78,216,0.95)] transition-all hover:-translate-y-0.5 hover:bg-blue-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {loading && scanTarget === "ip" ? "正在扫描..." : "开始环境评估"}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className={darkHero ? "text-slate-400" : "text-slate-500"}>快捷实测：</span>
            <button
              type="button"
              disabled={loading}
              onClick={() => runIpCheck("73.162.44.18")}
              className={quickButtonClass}
            >
              示例：美国住宅节点
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => runIpCheck("104.248.112.9")}
              className={quickButtonClass}
            >
              示例：高危机房节点
            </button>
          </div>

          {loading && scanTarget === "ip" && (
            <ScanStatus progress={scanProgress} message={scanMessage} darkHero={darkHero} />
          )}

          {error && (
            <p className={`mt-3 text-xs ${darkHero ? "text-rose-300" : "text-rose-600"}`}>{error}</p>
          )}

          {ipResult && (
            <div className={`mt-6 space-y-4 rounded-2xl border p-5 ${resultShellClass}`}>
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">检测目标</div>
                  <div
                    className={`mt-1 break-all font-mono text-lg font-bold tabular-nums ${
                      darkHero ? "text-white" : "text-[#0D1117]"
                    }`}
                  >
                    {ipResult.target}
                  </div>
                  {ipResult.sourcesUsed && ipResult.sourcesUsed.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ipResult.sourcesUsed.map((s) => (
                        <span
                          key={s}
                          className={`rounded px-2 py-0.5 text-[10px] ${sourceTagClass}`}
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <div className="text-right">
                    <div className={`text-[11px] ${metricLabelClass}`}>综合纯净度评分</div>
                    <span
                      className={`mt-1 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                        GRADE_BADGE_CLASS[ipResult.grade][darkHero ? "dark" : "light"]
                      }`}
                    >
                      {ipResult.grade}
                    </span>
                  </div>
                  <ScoreGauge
                    key={ipResult.target}
                    score={ipResult.score}
                    dark={darkHero}
                    ariaLabel="综合纯净度评分"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ["网络类型", ipResult.grid.networkType],
                  ["ASN / 运营商", ipResult.grid.asnOrg],
                  ["地理位置与时区", ipResult.grid.locationTz],
                  ["原生 / 广播属性", ipResult.grid.nativeStatus],
                  ["公开风险库命中", ipResult.grid.riskHit],
                  ["代理与路由特征", ipResult.grid.proxyFeature],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className={`rounded-lg border p-3 transition-colors ${metricCardClass}`}
                  >
                    <div className={`text-[11px] ${metricLabelClass}`}>{k}</div>
                    <div
                      className={`mt-1 text-xs font-medium leading-relaxed ${metricValueClass}`}
                    >
                      {v}
                    </div>
                  </div>
                ))}
              </div>

              <div className={`rounded-xl p-4 ${suggestionBoxClass}`}>
                <div className={`flex items-center gap-2 text-xs font-semibold ${suggestionTitleClass}`}>
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[#1E4ED8] shadow-[0_0_0_3px_rgba(78,125,224,0.16)]"
                  />
                  大头哥实战建议
                </div>
                <ul
                  className={`mt-2 space-y-1.5 text-xs leading-relaxed ${suggestionTextClass}`}
                >
                  {ipResult.recommendations.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
              <p className={`text-[11px] leading-5 ${disclaimerClass}`}>
                {ipResult.disclaimer}
              </p>
            </div>
          )}
        </div>
      )}

      {mode === "ig" && (
        <div className="mt-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={igHandle}
              disabled={loading}
              onChange={(e) => setIgHandle(e.target.value)}
              placeholder="IG 账号句柄，如 @your_factory"
              className={inputClass}
            />
            <input
              type="number"
              value={igViews}
              disabled={loading}
              onChange={(e) => setIgViews(e.target.value)}
              placeholder="近期 Reels 平均播放（如 220）"
              className={inputClass}
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => runIgCheck()}
              className="rounded-xl bg-cobalt px-6 py-3 text-sm font-semibold text-white shadow-[0_16px_38px_-20px_rgba(30,78,216,0.95)] transition-all hover:-translate-y-0.5 hover:bg-blue-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {loading && scanTarget === "ig" ? "正在扫描..." : "生成深度诊断"}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className={darkHero ? "text-slate-400" : "text-slate-500"}>快捷实测：</span>
            <button
              type="button"
              disabled={loading}
              onClick={() => runIgCheck("@cnc_factory_demo", "210")}
              className={quickButtonClass}
            >
              示例：外贸工厂 200 播放卡点号
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => runIgCheck("@dtc_brand_demo", "1850")}
              className={quickButtonClass}
            >
              示例：跨境品牌低询盘号
            </button>
          </div>

          {loading && scanTarget === "ig" && (
            <ScanStatus progress={scanProgress} message={scanMessage} darkHero={darkHero} />
          )}

          {error && (
            <p className={`mt-3 text-xs ${darkHero ? "text-rose-300" : "text-rose-600"}`}>{error}</p>
          )}

          {igResult && (
            <div className={`mt-6 space-y-4 rounded-2xl border p-5 ${resultShellClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-5">
                <div className="min-w-0">
                  <div
                    className={`break-all font-mono text-lg font-bold tabular-nums ${
                      darkHero ? "text-white" : "text-[#0D1117]"
                    }`}
                  >
                    {igResult.handle}
                  </div>
                  <div
                    className={`mt-1 max-w-md text-xs leading-5 ${
                      darkHero ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    {igResult.status}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <div className="text-right">
                    <div className={`text-[11px] ${metricLabelClass}`}>账号健康度综合评分</div>
                    <div className="mt-1 text-[10px] tracking-[0.14em] text-slate-500">5 维加权</div>
                  </div>
                  <ScoreGauge
                    key={igResult.handle}
                    score={igResult.score}
                    dark={darkHero}
                    ariaLabel="账号健康度综合评分"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {igResult.dimensions.map((d) => (
                  <div
                    key={d.label}
                    className={`rounded-lg border p-3 transition-colors ${metricCardClass}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={metricLabelClass}>{d.label}</span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          darkHero ? "text-cobalt" : "text-[#0D1117]"
                        }`}
                      >
                        {d.score}
                      </span>
                    </div>
                    <p className={`mt-1.5 text-[11px] leading-relaxed ${metricNoteClass}`}>
                      {d.note}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5">
                <div className={`flex items-center gap-2 text-xs font-semibold ${suggestionTitleClass}`}>
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[#1E4ED8] shadow-[0_0_0_3px_rgba(78,125,224,0.16)]"
                  />
                  大头哥实战优化建议
                </div>
                {igResult.actions.map((a) => (
                  <div
                    key={a.title}
                    className={`rounded-lg border p-3.5 transition-colors ${metricCardClass}`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                          darkHero ? "bg-cobalt/20 text-blue-300" : "bg-blue-50 text-[#1E4ED8]"
                        }`}
                      >
                        {a.priority}
                      </span>
                      <span className="text-xs font-semibold">{a.title}</span>
                    </div>
                    <p
                      className={`mt-1.5 text-xs leading-relaxed ${
                        darkHero ? "text-slate-300" : "text-slate-600"
                      }`}
                    >
                      {a.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => window.dispatchEvent(new Event("xueins-quota-change"))}
        reason="当前 IP 今日 5 次免费检测额度已用完。免费注册/登录后即可继续进行 IP 环境评估与 IG 账号诊断。"
      />
    </div>
  );
}
