"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ScanSearch } from "lucide-react";
import type { IpAssessmentResult } from "@/lib/ip";
import type { IgChatHistoryItem, IgDiagnosisResult } from "@/lib/ai";
import AuthModal from "./AuthModal";
import ScoreGauge from "./ScoreGauge";
import { useToast } from "./ToastProvider";

type Mode = "ip" | "ig";

const SCAN_DURATION_MS = 650;
const SCAN_COMPLETION_HOLD_MS = 120;
const IG_CHAT_LIMIT = 3;

type IgDiagnosisResponse = IgDiagnosisResult & {
  code?: string;
  error?: string;
  chat?: {
    sessionId?: string;
    remainingFollowUps?: number;
  };
};

const SCAN_MESSAGES: Record<Mode, string[]> = {
  ip: [
    "正在解析出口 IP 指纹…",
    "正在交叉比对代理与机房特征…",
    "正在核验风控与 DNSBL 记录…",
    "正在生成综合纯净度结论…",
  ],
  ig: [
    "正在抓取公开主页与近期 Reels…",
    "正在读取粉丝、帖数与公开数据…",
    "正在调用模型生成账号开场分析…",
    "正在准备 AI 运营诊断对话…",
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
    light: "border-[#B45309]/20 bg-[#B45309]/5 text-[#B45309]",
  },
  "高危慎用": {
    dark: "border-rose-400/25 bg-rose-400/10 text-rose-300",
    light: "border-rose-200 bg-rose-50 text-rose-700",
  },
};

type MetricTone = "ok" | "warn" | "danger";

const METRIC_DOT_CLASS: Record<MetricTone, { dark: string; light: string }> = {
  ok: {
    dark: "bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.14)]",
    light: "bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.14)]",
  },
  warn: {
    dark: "bg-amber-300 shadow-[0_0_0_3px_rgba(252,211,77,0.14)]",
    light: "bg-[#B45309] shadow-[0_0_0_3px_rgba(180,83,9,0.14)]",
  },
  danger: {
    dark: "bg-rose-400 shadow-[0_0_0_3px_rgba(251,113,133,0.14)]",
    light: "bg-rose-600 shadow-[0_0_0_3px_rgba(225,29,72,0.14)]",
  },
};

const METRIC_TONE_LABEL: Record<MetricTone, string> = {
  ok: "状态正常",
  warn: "建议观察",
  danger: "风险较高",
};

const RISK_SEVERE_PATTERN =
  /恶意 DNSBL 命中 [1-9]\d*|离线情报命中|滥用(?:行为)?标记|近期滥用标记|自动化流量标记|置信度\s*(?:[5-9]\d|100)%|欺诈评分\s*(?:[7-9]\d|100)\/100|风险指数\s*(?:[5-9]\d|100)\/100|风控评分\s*(?:[6-9]\d|100)\/100/;

const RISK_ANY_PATTERN =
  /恶意 DNSBL 命中 [1-9]\d*|离线情报命中|滥用(?:行为)?标记|近期滥用标记|自动化流量标记|置信度\s*(?:[1-9]\d?|100)%|欺诈评分\s*\d+\/100|风险指数\s*\d+\/100|风控评分\s*\d+\/100/;

function maskIpAddress(ip: string) {
  const value = ip.trim();
  if (value.includes(".")) {
    const parts = value.split(".");
    if (parts.length === 4) return `${parts[0]}.***.***.${parts[3]}`;
  }
  if (value.includes(":")) {
    const parts = value.split(":");
    if (parts.length > 2) {
      return `${parts[0]}:***:***:${parts[parts.length - 1]}`;
    }
  }
  return value;
}

function formatIgCount(value: number | null | undefined) {
  return typeof value === "number" ? value.toLocaleString("zh-CN") : "—";
}

function formatIgViews(value: number | null | undefined) {
  return typeof value === "number" ? value.toLocaleString("zh-CN") : "公开数据未返回";
}

function inferMetricTone(label: string, value: string): MetricTone {
  const text = value || "";
  switch (label) {
    case "网络类型":
      if (/机房|数据中心|非住宅|内网|保留地址|VPN|代理|Tor/.test(text)) return "danger";
      if (/候选|待确认|无法确认|未通过|未完成/.test(text)) return "warn";
      if (/住宅|家宽|原生/.test(text)) return "ok";
      return "warn";
    case "ASN / 运营商":
      return /未知|暂不可用|待确认/.test(text) ? "warn" : "ok";
    case "地理位置与时区":
      return /暂不可用|未知|待确认/.test(text) ? "warn" : "ok";
    case "原生 / 广播属性":
      if (/不一致|冲突|不符|广播|非原生/.test(text)) return "danger";
      if (/原生属性已确认/.test(text)) return "ok";
      if (/原生/.test(text) && !/未核验|未确认|待确认|无法/.test(text)) return "ok";
      return "warn";
    case "公开风险库命中":
      if (/暂不可用|证据不足|未完成|数据缺失/.test(text)) return "warn";
      if (RISK_SEVERE_PATTERN.test(text)) return "danger";
      if (
        /恶意 DNSBL 0\/\d+|未命中|未发现|未见/.test(text) &&
        !/(历史滥用|欺诈评分|风险指数|风控评分|滥用(?:行为)?标记|近期滥用标记|自动化流量标记)/.test(
          text
        )
      ) {
        return "ok";
      }
      if (
        /(历史滥用|欺诈评分|风险指数|风控评分|滥用(?:行为)?标记|近期滥用标记|自动化流量标记)/.test(
          text
        )
      ) {
        return "warn";
      }
      return "warn";
    case "代理与路由特征":
      if (/暂不可用|未完成|数据缺失/.test(text)) return "warn";
      if (
        /内网|保留地址|Tor 匿名出口|住宅代理特征|VPN \/ 代理转发特征|中继特征|Bot \/ 代理节点特征|多源一致标记/.test(
          text
        )
      ) {
        return "danger";
      }
      if (/常规住宅网络路由特征/.test(text) && !/机房|移动蜂窝|非住宅/.test(text)) return "ok";
      if (/未发现代理标记/.test(text) && !/机房|移动蜂窝|非住宅|仍待确认/.test(text)) {
        return "ok";
      }
      return "warn";
    default:
      return "warn";
  }
}

function summarizeIpResult(result: IpAssessmentResult): string {
  const { grid, score } = result;
  const [locationPart] = grid.locationTz.split(" · ");
  const location =
    locationPart && !/暂不可用|未知/.test(locationPart) ? locationPart.trim() : "";
  const networkBase = grid.networkType
    .replace(/\s*·.*$/, "")
    .replace(/（.*?）/g, "")
    .trim();

  let networkName = "当前网络";
  if (/非住宅/.test(networkBase)) networkName = "非住宅网络";
  else if (/候选/.test(networkBase)) networkName = "住宅家宽候选网络";
  else if (/住宅|家宽/.test(networkBase)) networkName = "住宅宽带网络";
  else if (/机房|数据中心|云/.test(networkBase)) networkName = "机房网络";
  else if (/移动|蜂窝/.test(networkBase)) networkName = "移动蜂窝网络";
  else if (/内网|保留/.test(networkBase)) networkName = "内网 / 保留地址";
  else if (networkBase) {
    networkName = networkBase.endsWith("网络") ? networkBase : `${networkBase}网络`;
  }

  const head = location ? `${location}${networkName}` : networkName;
  const isCandidate = /候选/.test(networkBase);
  const isNonResidentialNetwork = /非住宅|机房|数据中心|移动|蜂窝|内网|保留/.test(networkBase);
  const isConfirmedResidential =
    /住宅|家宽/.test(networkBase) && !isCandidate && !isNonResidentialNetwork;
  const nativeMismatch = /不一致|冲突|不符|非原生/.test(grid.nativeStatus);
  const nativeOk =
    /原生/.test(grid.nativeStatus) &&
    /一致|已确认|通过/.test(grid.nativeStatus) &&
    !nativeMismatch;
  const nativeText = nativeMismatch
    ? "原生属地存在冲突"
    : nativeOk
      ? "原生属地一致"
      : "原生属性待确认";
  const riskText = grid.riskHit || "";
  const riskUnavailable = /暂不可用|证据不足|未完成|数据缺失/.test(riskText);

  if (score >= 80) {
    if (RISK_SEVERE_PATTERN.test(riskText)) {
      return `${head}，${nativeText}，仍命中高危风控记录，建议先完成合规排查。`;
    }
    if (riskUnavailable) {
      return `${head}，${nativeText}，部分风险数据暂不可用，建议复测后再用于 IG 日常运营。`;
    }
    if (isCandidate) {
      return `${head}，${nativeText}，住宅属性仍待确认，建议先完成复核。`;
    }
    if (!isConfirmedResidential) {
      return `${head}，${nativeText}，属于非住宅网络，不建议作为 IG 长期固定节点。`;
    }
    if (RISK_ANY_PATTERN.test(riskText)) {
      return `${head}，${nativeText}，未发现高危恶意命中，但存在需观察的风控记录。`;
    }
    return `${head}，${nativeText}，未发现高危风控记录，适合 IG 日常运营。`;
  }

  if (score >= 55) {
    if (riskUnavailable) {
      return `${head}，${nativeText}，风险数据尚不完整，建议先复测并保持当前节点不变。`;
    }
    if (isCandidate) {
      return `${head}，${nativeText}，住宅属性仍待确认，且存在需观察的风控信号。`;
    }
    if (isNonResidentialNetwork) {
      return `${head}，${nativeText}，属于非住宅网络且存在需观察的风控信号，建议更换为固定住宅节点后再用于 IG 运营。`;
    }
    return `${head}，${nativeText}，存在需要观察的风控信号，建议先排查后再用于 IG 运营。`;
  }

  if (RISK_SEVERE_PATTERN.test(riskText)) {
    return `${head}，${nativeText}，命中高危风控记录，不建议用于 IG 核心账号。`;
  }
  return `${head}，${nativeText}，当前综合风险偏高，不建议用于 IG 核心账号。`;
}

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
          className="h-full rounded-full bg-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ipResult, setIpResult] = useState<IpAssessmentResult | null>(null);
  const [igResult, setIgResult] = useState<IgDiagnosisResult | null>(null);
  const [igChatSessionId, setIgChatSessionId] = useState<string | null>(null);
  const [igChatRemaining, setIgChatRemaining] = useState(IG_CHAT_LIMIT);
  const [igChatMessages, setIgChatMessages] = useState<IgChatHistoryItem[]>([]);
  const [igChatInput, setIgChatInput] = useState("");
  const [igChatLoading, setIgChatLoading] = useState(false);
  const [igChatError, setIgChatError] = useState("");
  const [ipMasked, setIpMasked] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [scanTarget, setScanTarget] = useState<Mode | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanMessage, setScanMessage] = useState("");
  const scanTimerRef = useRef<number | null>(null);
  const scanStartedAtRef = useRef(0);
  const igChatListRef = useRef<HTMLDivElement | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    return () => {
      if (scanTimerRef.current !== null) {
        window.clearInterval(scanTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const list = igChatListRef.current;
    if (!list) return;
    if (igChatMessages.length <= 1) {
      list.scrollTop = 0;
    } else {
      list.scrollTop = list.scrollHeight;
    }
  }, [igChatMessages, igChatLoading, mode]);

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
    setIpMasked(false);
    startScan("ip");
    try {
      const res = await fetch("/api/diagnose/ip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip: val }),
      });
      const data = await res.json();
      if (res.status === 429 && data.code === "USER_QUOTA_EXCEEDED") {
        await finishScan();
        setError(data.error || "该账号今日检测额度已用完，请明天再试。");
        return;
      }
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

  const runIgCheck = async (targetHandle?: string) => {
    if (loading || igChatLoading) return;
    const val = (targetHandle ?? igHandle).trim();
    if (!val) {
      setError("请输入 Instagram 公开账号句柄（如 @your_factory）");
      return;
    }
    setIgHandle(val);
    setLoading(true);
    setError("");
    setIgResult(null);
    setIgChatSessionId(null);
    setIgChatRemaining(IG_CHAT_LIMIT);
    setIgChatMessages([]);
    setIgChatInput("");
    setIgChatError("");
    setIgChatLoading(false);
    startScan("ig");
    try {
      const res = await fetch("/api/diagnose/ig", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle: val }),
      });
      const data = (await res.json()) as IgDiagnosisResponse;
      if (res.status === 429 && data.code === "USER_QUOTA_EXCEEDED") {
        await finishScan();
        setError(data.error || "该账号今日检测额度已用完，请明天再试。");
        return;
      }
      if (res.status === 429 && data.code === "QUOTA_EXCEEDED") {
        await finishScan();
        setAuthModalOpen(true);
        return;
      }
      if (!res.ok) throw new Error(data.error || "诊断失败");
      await finishScan();
      setIgResult(data);
      setIgChatSessionId(
        typeof data.chat?.sessionId === "string" ? data.chat.sessionId : null
      );
      const remaining = data.chat?.remainingFollowUps;
      setIgChatRemaining(
        typeof remaining === "number"
          ? Math.max(0, Math.min(IG_CHAT_LIMIT, remaining))
          : 0
      );
      setIgChatMessages(
        data.openingMessage
          ? [{ role: "assistant", content: data.openingMessage }]
          : []
      );
      window.dispatchEvent(new Event("xueins-quota-change"));
    } catch (e: unknown) {
      await finishScan();
      setError(e instanceof Error ? e.message : "诊断失败");
    } finally {
      stopScan();
      setLoading(false);
    }
  };

  const sendIgChat = async () => {
    const question = igChatInput.trim();
    if (
      !question ||
      !igResult ||
      !igChatSessionId ||
      igChatLoading ||
      igChatRemaining <= 0 ||
      loading
    ) {
      return;
    }

    const history = igChatMessages;
    const nextMessages: IgChatHistoryItem[] = [
      ...history,
      { role: "user", content: question },
    ];
    setIgChatError("");
    setIgChatInput("");
    setIgChatMessages(nextMessages);
    setIgChatLoading(true);

    try {
      const res = await fetch("/api/diagnose/ig/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: igChatSessionId,
          snapshot: igResult.snapshot,
          history,
          message: question,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        remainingFollowUps?: number;
        error?: string;
        code?: string;
      };

      if (!res.ok) {
        if (data.code === "IG_CHAT_LIMIT_REACHED") {
          setIgChatRemaining(0);
        }
        setIgChatMessages(history);
        if (data.code !== "IG_CHAT_LIMIT_REACHED") {
          setIgChatInput(question);
        }
        setIgChatError(data.error || "发送失败，请稍后重试");
        return;
      }

      const reply = typeof data.reply === "string" ? data.reply.trim() : "";
      if (!reply) {
        setIgChatMessages(history);
        setIgChatInput(question);
        setIgChatError("AI 没有返回有效内容，请稍后重试");
        return;
      }

      const nextRemaining =
        typeof data.remainingFollowUps === "number"
          ? Math.max(0, Math.min(IG_CHAT_LIMIT, data.remainingFollowUps))
          : Math.max(0, igChatRemaining - 1);
      setIgChatRemaining(nextRemaining);
      setIgChatMessages([
        ...nextMessages,
        { role: "assistant", content: reply },
      ]);
    } catch {
      setIgChatMessages(history);
      setIgChatInput(question);
      setIgChatError("对话请求失败，请检查网络后重试");
    } finally {
      setIgChatLoading(false);
    }
  };

  const inputClass = `rounded-xl border px-4 py-3 font-mono text-sm outline-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus:border-cobalt disabled:cursor-not-allowed disabled:opacity-60 ${
    darkHero
      ? "border-slate-700 bg-obsidian text-white placeholder:text-slate-500"
      : "border-slate-300 bg-velvet text-obsidian"
  }`;

  const quickButtonClass = `rounded-md border px-2.5 py-1 text-xs transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-cobalt disabled:cursor-not-allowed disabled:opacity-50 ${
    darkHero
      ? "border-slate-600/40 text-slate-300 hover:text-white"
      : "border-slate-200 bg-white text-slate-600 hover:text-cobalt"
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
  const disclaimerClass = darkHero ? "text-slate-400" : "text-slate-500";
  const suggestionBoxClass = darkHero
    ? "border border-cobalt/30 bg-cobalt/10"
    : "border-l-4 border-[#1E4ED8] bg-blue-50/90 text-[#0D1117]";
  const suggestionTitleClass = darkHero ? "text-blue-300" : "text-[#1E4ED8]";
  const suggestionTextClass = darkHero ? "text-slate-200" : "text-[#0D1117]";
  const scorePanelClass = darkHero
    ? "border-slate-700/40 bg-slate-950/40"
    : "border-slate-200 bg-white shadow-sm";
  const ipActionButtonClass = darkHero
    ? "border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:bg-white/[0.07] hover:text-white"
    : "border-slate-200 bg-white text-slate-600 hover:border-cobalt/40 hover:text-cobalt";
  const ipMaskActiveButtonClass = darkHero
    ? "border-cobalt/45 bg-cobalt/15 text-blue-200"
    : "border-cobalt/35 bg-blue-50 text-[#1E4ED8]";
  const igChatShellClass = darkHero
    ? "border-slate-700/50 bg-slate-950/45 text-white shadow-[0_30px_70px_-48px_rgba(0,0,0,0.8)]"
    : "border-slate-200 bg-white text-[#0D1117] shadow-[0_24px_60px_-44px_rgba(15,23,42,0.28)]";
  const igChatDividerClass = darkHero ? "border-slate-700/40" : "border-slate-200/80";
  const igChatAssistantClass = darkHero
    ? "border-slate-700/40 bg-slate-900/70 text-slate-200"
    : "border-slate-200 bg-[#F6F7F9] text-slate-700";
  const igChatUserClass =
    "border-transparent bg-cobalt text-white shadow-[0_16px_36px_-24px_rgba(30,78,216,0.95)]";
  const igChatInputClass = darkHero
    ? "border-slate-700 bg-slate-950/60 text-white placeholder:text-slate-500"
    : "border-slate-200 bg-[#F6F7F9] text-[#0D1117] placeholder:text-slate-400";
  const igChatEndClass = darkHero
    ? "border-cobalt/25 bg-cobalt/10 text-slate-200"
    : "border-cobalt/15 bg-blue-50/80 text-slate-700";

  const displayedIp = ipResult
    ? ipMasked
      ? maskIpAddress(ipResult.target)
      : ipResult.target
    : "";
  const ipSummary = ipResult ? summarizeIpResult(ipResult) : "";
  const igSnapshot = igResult?.snapshot ?? null;
  const igLocation = igSnapshot?.location || "公开资料未标注";
  const igLanguage = igSnapshot?.language || "公开资料未标注";
  const igReelsCount = igSnapshot?.reels ?? igSnapshot?.reelsSampled ?? null;

  const handleCopyIp = async () => {
    if (!ipResult) return;
    try {
      await navigator.clipboard.writeText(displayedIp);
      showToast(ipMasked ? "已复制打码后的 IP" : "已复制 IP", "success");
    } catch {
      showToast("复制失败，请手动选择 IP 复制", "error");
    }
  };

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
          className={`grid w-full grid-cols-2 rounded-xl p-1 sm:inline-flex sm:w-auto ${
            darkHero ? "bg-slate-900/65 ring-1 ring-white/[0.04]" : "bg-slate-100"
          }`}
        >
          <button
            type="button"
            disabled={loading}
            onClick={() => switchMode("ip")}
            className={`whitespace-nowrap rounded-lg px-2 py-2 text-center text-[11px] font-medium transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] disabled:cursor-not-allowed sm:px-4 sm:text-sm ${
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
            className={`whitespace-nowrap rounded-lg px-2 py-2 text-center text-[11px] font-medium transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] disabled:cursor-not-allowed sm:px-4 sm:text-sm ${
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
          未登录每 IP 每日 5 次免费 · 登录后按账号每日额度继续检测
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
              className="rounded-xl bg-cobalt px-6 py-3 text-sm font-semibold text-white shadow-[0_16px_38px_-20px_rgba(30,78,216,0.95)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:bg-blue-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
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
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0 w-full sm:flex-1">
                  <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-2.5">
                    <span
                      className={`break-all font-mono text-2xl font-bold leading-tight tabular-nums sm:text-[28px] ${
                        darkHero ? "text-white" : "text-[#0D1117]"
                      }`}
                    >
                      {displayedIp}
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyIp}
                        aria-label="复制当前显示的 IP"
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${ipActionButtonClass}`}
                      >
                        复制
                      </button>
                      <button
                        type="button"
                        onClick={() => setIpMasked((current) => !current)}
                        aria-label={ipMasked ? "显示完整 IP" : "隐藏 IP 中间两段"}
                        aria-pressed={ipMasked}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          ipMasked ? ipMaskActiveButtonClass : ipActionButtonClass
                        }`}
                      >
                        {ipMasked ? "显示" : "打码"}
                      </button>
                    </span>
                  </div>
                  <p
                    className={`mt-3 border-l-2 border-cobalt/45 pl-3 text-sm font-semibold leading-relaxed ${
                      darkHero ? "text-slate-100" : "text-[#0D1117]"
                    }`}
                  >
                    {ipSummary}
                  </p>
                </div>
                <div
                  className={`shrink-0 whitespace-nowrap pt-1 text-[10px] tracking-[0.08em] ${
                    darkHero ? "text-slate-400/85" : "text-slate-500"
                  }`}
                >
                  已完成多维风控交叉核验
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_168px] lg:items-start">
                <div className="order-2 grid gap-3 sm:grid-cols-2 lg:order-1 lg:grid-cols-3">
                  {[
                    ["网络类型", ipResult.grid.networkType],
                    ["ASN / 运营商", ipResult.grid.asnOrg],
                    ["地理位置与时区", ipResult.grid.locationTz],
                    ["原生 / 广播属性", ipResult.grid.nativeStatus],
                    ["公开风险库命中", ipResult.grid.riskHit],
                    ["代理与路由特征", ipResult.grid.proxyFeature],
                  ].map(([k, v]) => {
                    const tone = inferMetricTone(k, v);
                    return (
                      <div
                        key={k}
                        className={`rounded-lg border p-3 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${metricCardClass}`}
                      >
                        <div className={`text-[11px] ${metricLabelClass}`}>{k}</div>
                        <div
                          className={`mt-1 flex items-start gap-2 text-xs font-medium leading-relaxed ${metricValueClass}`}
                        >
                          <span
                            aria-hidden="true"
                            title={METRIC_TONE_LABEL[tone]}
                            className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                              METRIC_DOT_CLASS[tone][darkHero ? "dark" : "light"]
                            }`}
                          />
                          <span>{v}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <aside
                  className={`order-1 flex flex-col items-center justify-center rounded-xl border px-4 py-5 lg:order-2 ${scorePanelClass}`}
                >
                  <div className={`text-[11px] ${metricLabelClass}`}>综合纯净度评分</div>
                  <div className="mt-2">
                    <ScoreGauge
                      key={ipResult.target}
                      score={ipResult.score}
                      dark={darkHero}
                      ariaLabel="综合纯净度评分"
                    />
                  </div>
                  <span
                    className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                      GRADE_BADGE_CLASS[ipResult.grade][darkHero ? "dark" : "light"]
                    }`}
                  >
                    {ipResult.grade}
                  </span>
                </aside>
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
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={igHandle}
              disabled={loading || igChatLoading}
              onChange={(e) => setIgHandle(e.target.value)}
              placeholder="输入 IG 公开账号句柄，如 @your_factory"
              aria-label="Instagram 公开账号句柄"
              className={inputClass}
            />
            <button
              type="button"
              disabled={loading || igChatLoading}
              onClick={() => runIgCheck()}
              className="rounded-xl bg-cobalt px-6 py-3 text-sm font-semibold text-white shadow-[0_16px_38px_-20px_rgba(30,78,216,0.95)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:bg-blue-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {loading && scanTarget === "ig" ? "正在扫描..." : "抓取并诊断"}
            </button>
          </div>

          <p className={`mt-3 text-xs leading-5 ${darkHero ? "text-slate-400" : "text-slate-500"}`}>
            将抓取该账号的公开主页、近期 Reels 与公开资料，再由 AI 生成账号开场诊断。每次分析可继续追问 3 次；私密账号或数据不足时会在结果中说明，真实抓取通常需要 30–120 秒。
          </p>

          {loading && scanTarget === "ig" && (
            <ScanStatus progress={scanProgress} message={scanMessage} darkHero={darkHero} />
          )}

          {error && (
            <p className={`mt-3 text-xs ${darkHero ? "text-rose-300" : "text-rose-600"}`}>{error}</p>
          )}

          {igResult && (
            <div className="mt-6 space-y-4">
              <div className={`rounded-2xl border p-5 ${resultShellClass}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                      账号基础公开信息
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span
                        className={`break-all font-mono text-xl font-bold tabular-nums ${
                          darkHero ? "text-white" : "text-[#0D1117]"
                        }`}
                      >
                        {igResult.handle}
                      </span>
                      {igResult.snapshot.verified && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            darkHero
                              ? "border-cobalt/30 bg-cobalt/10 text-blue-300"
                              : "border-blue-200 bg-blue-50 text-[#1E4ED8]"
                          }`}
                        >
                          公开认证
                        </span>
                      )}
                      {igResult.snapshot.isPrivate && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            darkHero
                              ? "border-amber-400/25 bg-amber-400/10 text-amber-300"
                              : "border-[#B45309]/20 bg-[#B45309]/5 text-[#B45309]"
                          }`}
                        >
                          私密账号
                        </span>
                      )}
                    </div>
                    {igResult.snapshot.fullName && (
                      <p className={`mt-1 text-xs ${darkHero ? "text-slate-400" : "text-slate-500"}`}>
                        {igResult.snapshot.fullName}
                      </p>
                    )}
                  </div>
                  <div
                    className={`text-right text-[10px] leading-5 ${
                      darkHero ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    公开数据抓取于
                    <br />
                    {new Date(igResult.analyzedAt).toLocaleString("zh-CN", {
                      timeZone: "Asia/Shanghai",
                    })}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {[
                    {
                      label: "粉丝数",
                      value: formatIgCount(igResult.snapshot.followers),
                      mono: true,
                    },
                    {
                      label: "帖子数",
                      value: formatIgCount(igResult.snapshot.posts),
                      mono: true,
                    },
                    {
                      label: "Reels 数",
                      value: formatIgCount(igReelsCount),
                      mono: true,
                    },
                    {
                      label: "Reels 播放中位数",
                      value: formatIgViews(igResult.snapshot.medianReelsViews),
                      mono: igResult.snapshot.medianReelsViews !== null,
                    },
                    {
                      label: "Reels 最高播放",
                      value: formatIgViews(igResult.snapshot.maxReelsViews),
                      mono: igResult.snapshot.maxReelsViews !== null,
                    },
                    {
                      label: "公开所在地",
                      value: igLocation,
                      mono: false,
                    },
                    {
                      label: "语言特征",
                      value: igLanguage,
                      mono: false,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`rounded-lg border p-3 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${metricCardClass}`}
                    >
                      <div className={`text-[11px] ${metricLabelClass}`}>{item.label}</div>
                      <div
                        className={`mt-1 ${
                          item.mono
                            ? "font-mono text-sm font-bold tabular-nums"
                            : "text-xs font-medium"
                        } ${metricValueClass}`}
                      >
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  className={`mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] leading-5 ${
                    darkHero ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  <span>
                    Reels 数、播放中位数与最高播放均基于近期{" "}
                    {igResult.snapshot.reelsSampled} 条公开 Reels 样本
                  </span>
                  {igResult.snapshot.reelsSampled > igResult.snapshot.reelsWithViews && (
                    <span>其中 {igResult.snapshot.reelsWithViews} 条返回播放量</span>
                  )}
                </div>

                <p className={`mt-3 text-[11px] leading-5 ${disclaimerClass}`}>
                  {igResult.dataSource} · 分析时间{" "}
                  {new Date(igResult.analyzedAt).toLocaleString("zh-CN", {
                    timeZone: "Asia/Shanghai",
                  })}
                  。结果仅供运营参考，不代表 Meta 官方判断。
                </p>
              </div>

              <div className={`ig-chat-enter overflow-hidden rounded-2xl border ${igChatShellClass}`}>
                <div
                  className={`flex items-center justify-between gap-3 border-b px-5 py-4 ${igChatDividerClass}`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-[#1E4ED8] shadow-[0_0_0_3px_rgba(78,125,224,0.16)]"
                    />
                    <span className={`text-xs font-semibold ${suggestionTitleClass}`}>
                      AI 运营诊断对话
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      darkHero ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    剩余对话：{igChatRemaining}/{IG_CHAT_LIMIT}
                  </span>
                </div>

                <div
                  ref={igChatListRef}
                  aria-live="polite"
                  aria-label="AI 运营诊断对话记录"
                  className="max-h-[480px] space-y-4 overflow-y-auto px-5 py-4"
                >
                  {igChatMessages.map((message, index) => {
                    const isAssistant = message.role === "assistant";
                    return (
                      <div
                        key={`${message.role}-${index}`}
                        className={`flex ${isAssistant ? "justify-start" : "justify-end"}`}
                      >
                        <div
                          className={`max-w-[92%] rounded-2xl border px-4 py-3 text-xs leading-6 ${
                            isAssistant ? igChatAssistantClass : igChatUserClass
                          }`}
                        >
                          <div
                            className={`mb-1 text-[10px] font-semibold tracking-[0.08em] ${
                              isAssistant
                                ? darkHero
                                  ? "text-blue-300"
                                  : "text-[#1E4ED8]"
                                : "text-white/70"
                            }`}
                          >
                            {isAssistant
                              ? index === 0
                                ? "AI 开场分析"
                                : "大头哥 AI"
                              : "你"}
                          </div>
                          <div className="whitespace-pre-wrap break-words">
                            {message.content}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {igChatLoading && (
                    <div className="flex justify-start">
                      <div
                        className={`rounded-2xl border px-4 py-3 text-xs ${igChatAssistantClass}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex gap-1" aria-hidden="true">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cobalt" />
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cobalt [animation-delay:120ms]" />
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cobalt [animation-delay:240ms]" />
                          </span>
                          <span>AI 正在结合公开数据思考…</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className={`border-t px-5 py-4 ${igChatDividerClass}`}>
                  {igChatError && (
                    <p
                      className={`mb-3 text-[11px] leading-5 ${
                        darkHero ? "text-rose-300" : "text-rose-600"
                      }`}
                    >
                      {igChatError}
                    </p>
                  )}
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      void sendIgChat();
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={igChatInput}
                      maxLength={800}
                      disabled={igChatLoading || igChatRemaining <= 0}
                      onChange={(event) => setIgChatInput(event.target.value)}
                      placeholder={
                        igChatRemaining <= 0
                          ? "本次 3 轮免费深度分析已结束"
                          : "继续追问定位、内容、Reels 或转化问题…"
                      }
                      aria-label="继续追问账号运营问题"
                      className={`min-w-0 flex-1 rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus:border-cobalt disabled:cursor-not-allowed disabled:opacity-60 ${igChatInputClass}`}
                    />
                    <button
                      type="submit"
                      disabled={
                        igChatLoading ||
                        igChatRemaining <= 0 ||
                        !igChatInput.trim()
                      }
                      className="shrink-0 rounded-xl bg-cobalt px-4 py-3 text-sm font-semibold text-white shadow-[0_16px_38px_-20px_rgba(30,78,216,0.95)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:bg-blue-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
                    >
                      {igChatLoading ? "发送中..." : "发送"}
                    </button>
                  </form>

                  {igChatRemaining <= 0 && (
                    <div className={`mt-4 rounded-xl border p-4 ${igChatEndClass}`}>
                      <p className="text-xs leading-6">
                        本次 3 轮免费深度分析已结束。如需人工 1v1 深度诊断或陪跑支持，可前往深度咨询。
                      </p>
                      <Link
                        href="/consulting"
                        className="mt-3 inline-flex items-center rounded-lg bg-cobalt px-4 py-2 text-xs font-semibold text-white transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:bg-blue-700"
                      >
                        前往深度咨询
                      </Link>
                    </div>
                  )}
                </div>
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
