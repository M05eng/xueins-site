"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const inputClass =
  "mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] placeholder:text-slate-400 focus:border-cobalt";

export default function ResetPasswordForm() {
  const initializedRef = useRef(false);
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const queryParams = new URLSearchParams(window.location.search);
    const value = hashParams.get("token") || queryParams.get("token") || "";
    setToken(value);
    if (value) {
      window.history.replaceState(null, "", window.location.pathname);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => {
      window.location.assign("/tools");
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [done]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError("密码长度至少为 6 位");
      return;
    }
    if (password !== confirmPassword) {
      setError("两次输入的密码不一致");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "密码重置失败，请重新申请");
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "密码重置失败，请重新申请");
    } finally {
      setLoading(false);
    }
  };

  if (!ready) {
    return <p className="mt-6 text-sm text-slate-500">正在读取重置链接...</p>;
  }

  if (!token) {
    return (
      <div className="mt-6 space-y-4">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-700">
          重置链接无效或缺少令牌。请重新申请找回密码。
        </div>
        <Link
          href="/forgot-password"
          className="inline-flex rounded-xl bg-cobalt px-4 py-2.5 text-sm font-semibold text-white transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-blue-700"
        >
          重新申请重置密码
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="mt-6 space-y-4">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-700">
          密码已重置成功。你已自动登录，正在进入诊断工具...
        </div>
        <Link
          href="/tools"
          className="inline-flex rounded-xl border border-cobalt/30 bg-blue-50/60 px-4 py-2.5 text-sm font-semibold text-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-blue-100/70"
        >
          如果页面没有跳转，点击这里进入
        </Link>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="reset-password" className="block text-xs font-semibold text-obsidian">
          新密码（至少 6 位）
        </label>
        <input
          id="reset-password"
          type="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (error) setError("");
          }}
          autoComplete="new-password"
          placeholder="请输入新密码"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="reset-password-confirm" className="block text-xs font-semibold text-obsidian">
          确认新密码
        </label>
        <input
          id="reset-password-confirm"
          type="password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (error) setError("");
          }}
          autoComplete="new-password"
          placeholder="请再次输入新密码"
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
        {loading ? "提交中..." : "确认重置密码"}
      </button>
      <p className="text-center text-xs text-slate-500">
        重置成功后，旧登录会话将失效。
      </p>
    </form>
  );
}
