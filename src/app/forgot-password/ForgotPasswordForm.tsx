"use client";

import Link from "next/link";
import { useState } from "react";

const inputClass =
  "mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] placeholder:text-slate-400 focus:border-cobalt";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("请输入有效的邮箱地址");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "发送失败，请稍后重试");
      setSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "发送失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="mt-6 space-y-4">
        <div className="rounded-xl border border-blue-100/80 bg-blue-50/90 p-4 text-sm leading-6 text-slate-700">
          如果该邮箱已注册，我们已经向该邮箱发送了一封密码重置邮件。请查收，链接 30 分钟内有效。
        </div>
        <p className="text-xs leading-5 text-slate-500">
          没有收到？请检查垃圾邮件箱，或确认邮箱地址后重新提交。
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setError("");
            }}
            className="rounded-xl border border-cobalt/30 bg-blue-50/60 px-4 py-2.5 text-sm font-semibold text-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-blue-100/70"
          >
            换个邮箱 / 重新发送
          </button>
          <Link
            href="/"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-cobalt/30 hover:text-obsidian"
          >
            返回首页登录
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="forgot-email" className="block text-xs font-semibold text-obsidian">
          注册邮箱
        </label>
        <input
          id="forgot-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError("");
          }}
          placeholder="name@example.com"
          autoComplete="email"
          className={inputClass}
        />
      </div>
      {error && (
        <p role="alert" className="text-xs leading-5 text-rose-600">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-cobalt py-2.5 text-sm font-semibold text-white shadow-[0_14px_30px_-20px_rgba(30,78,216,0.95)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "发送中..." : "发送密码重置邮件"}
      </button>
      <p className="text-center text-xs">
        <Link href="/" className="font-medium text-cobalt hover:text-blue-700">
          返回首页
        </Link>
      </p>
    </form>
  );
}
