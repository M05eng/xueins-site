"use client";

import Link from "next/link";
import { useState } from "react";

export default function ConsultingPage() {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [subject, setSubject] = useState("企业外贸 IG 自然流定制咨询");
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setMsg("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "consulting", name, contact, subject, details }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "提交失败");
      if (data.delivered !== true) {
        throw new Error("邮件发送未成功，请稍后重试或直接邮件联系");
      }
      setStatus("ok");
      setMsg("工单已直达 xiaommu05@gmail.com，大头哥团队将在 24 小时内通过邮件与您联系。");
      setName("");
      setContact("");
      setDetails("");
    } catch (err: unknown) {
      setStatus("err");
      setMsg(err instanceof Error ? err.message : "提交失败");
    }
  };

  return (
    <div className="bg-white py-14">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-obsidian">深度咨询</h1>
        <p className="mt-2 text-sm text-slate-600">
          全站无二维码。提交下方工单将直接发送至 <span className="font-mono text-obsidian">xiaommu05@gmail.com</span>。
        </p>

        <form onSubmit={submit} className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-velvet p-6 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-obsidian">您的称呼 / 公司名 *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt"
                placeholder="例如：张先生 · 深圳某机械厂"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-obsidian">联系邮箱 / 微信号 *</label>
              <input
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt"
                placeholder="用于接收回复的邮箱或微信"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-obsidian">咨询方向</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt"
            >
              <option>企业外贸 IG 自然流定制咨询</option>
              <option>一对一陪跑营（¥5,676）咨询</option>
              <option>系统课程（¥498 / ¥3,288）咨询</option>
              <option>其他商务合作</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-obsidian">当前账号情况与核心诉求 *</label>
            <textarea
              required
              rows={5}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-cobalt"
              placeholder="请简述您的主营产品、目前是否已有 IG 账号、遇到的核心卡点..."
            />
          </div>

          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full rounded-xl bg-cobalt py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {status === "loading" ? "正在发送工单..." : "提交咨询工单"}
          </button>

          {msg && (
            <p className={`text-xs ${status === "ok" ? "text-emerald-700" : "text-rose-600"}`}>
              {msg}
            </p>
          )}
        </form>

        <div className="mt-8 flex items-center justify-between rounded-xl border border-slate-200 px-5 py-4 text-xs text-slate-600">
          <span>需要 Facebook / Instagram 账号停用、被盗或 BM 受限专项申诉支持？</span>
          <Link href="/support/appeal" className="font-semibold text-cobalt hover:underline">
            进入专项申诉通道 →
          </Link>
        </div>
      </div>
    </div>
  );
}
