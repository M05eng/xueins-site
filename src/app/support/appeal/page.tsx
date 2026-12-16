"use client";

import { useState } from "react";

const ISSUES = [
  "Instagram 180 天暂停申诉",
  "Instagram 账号永久停用评估",
  "账号被盗 / 邮箱手机号被改找回",
  "2FA 双重验证密钥丢失",
  "Facebook 主页 / 广告账号 / BM 受限",
  "品牌侵权 / 假冒账号投诉处理",
];

export default function AppealSupportPage() {
  const [issue, setIssue] = useState(ISSUES[0]);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "appeal", name, contact, subject: issue, details }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "提交失败");
      if (data.delivered !== true) {
        throw new Error("邮件发送未成功，请稍后重试");
      }
      setStatus("ok");
      setMsg("专项申诉评估申请已发送至 xiaommu05@gmail.com，我们将尽快评估并邮件回复。");
      setName("");
      setContact("");
      setDetails("");
    } catch (err: unknown) {
      setStatus("err");
      setMsg(err instanceof Error ? err.message : "提交失败");
    }
  };

  return (
    <div className="bg-velvet py-14">
      <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          独立第三方声明：大头哥讲ins 为独立运营咨询方，非 Meta 官方机构。我们严守安全底线，<strong>绝不索要您的账号密码、短信验证码或浏览器 Cookie</strong>。
        </div>

        <div>
          <h1 className="text-3xl font-bold text-obsidian">账号异常申诉与救援支持</h1>
          <p className="mt-2 text-sm text-slate-600">
            针对外贸与跨境企业核心账号遇到的 180 天暂停、停用、被盗及 BM 受限问题，提供合规排查与申诉方案评估。
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ISSUES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setIssue(item)}
              className={`rounded-xl border p-4 text-left text-xs font-semibold transition ${
                issue === item
                  ? "border-cobalt bg-white text-cobalt shadow-sm"
                  : "border-slate-200 bg-white text-obsidian hover:border-slate-300"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="text-sm font-bold text-obsidian">提交异常检查申请表（直达 xiaommu05@gmail.com）</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="您的称呼 / 企业名称 *"
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-cobalt"
            />
            <input
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="联系邮箱 *"
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-cobalt"
            />
          </div>
          <input
            value={issue}
            onChange={(e) => setIssue(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-velvet px-4 py-2.5 text-sm font-medium text-obsidian"
          />
          <textarea
            required
            rows={5}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="请描述账号句柄、异常发生时间、系统提示截图文字及您已尝试过的申诉步骤（请勿填写密码）..."
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-cobalt"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full rounded-xl bg-obsidian py-3 text-sm font-semibold text-white hover:bg-cobalt disabled:opacity-60"
          >
            {status === "loading" ? "正在提交..." : "提交专项评估申请"}
          </button>
          {msg && <p className="text-xs text-cobalt">{msg}</p>}
        </form>
      </div>
    </div>
  );
}
