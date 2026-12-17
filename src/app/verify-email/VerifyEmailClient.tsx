"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Status = "verifying" | "success" | "error";

export default function VerifyEmailClient() {
  const [status, setStatus] = useState<Status>("verifying");
  const [error, setError] = useState("");
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const queryParams = new URLSearchParams(window.location.search);
    const token = hashParams.get("token") || queryParams.get("token") || "";
    if (token) {
      window.history.replaceState(null, "", window.location.pathname);
    }

    if (!token) {
      setStatus("error");
      setError("验证链接缺少令牌，请重新发送验证邮件。");
      return;
    }

    const verify = async () => {
      try {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "验证失败，请稍后重试");
        setStatus("success");
      } catch (err: unknown) {
        setStatus("error");
        setError(err instanceof Error ? err.message : "验证失败，请稍后重试");
      }
    };
    void verify();
  }, []);

  useEffect(() => {
    if (status !== "success") return;
    const timer = window.setTimeout(() => {
      window.location.assign("/tools");
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [status]);

  return (
    <div className="mt-6 space-y-4">
      {status === "verifying" && (
        <div className="rounded-xl border border-blue-100/80 bg-blue-50/90 p-4 text-sm leading-6 text-slate-700">
          正在验证邮箱，请稍候...
        </div>
      )}
      {status === "success" && (
        <>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-700">
            邮箱验证成功，已自动登录。正在进入诊断工具...
          </div>
          <Link
            href="/tools"
            className="inline-flex rounded-xl border border-cobalt/30 bg-blue-50/60 px-4 py-2.5 text-sm font-semibold text-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-blue-100/70"
          >
            如果页面没有跳转，点击这里进入
          </Link>
        </>
      )}
      {status === "error" && (
        <>
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-700">
            {error}
          </div>
          <p className="text-xs leading-5 text-slate-500">
            请返回首页，在登录窗口中使用该邮箱登录；系统会提示你重新发送验证邮件。
          </p>
          <Link
            href="/"
            className="inline-flex rounded-xl bg-cobalt px-4 py-2.5 text-sm font-semibold text-white transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-blue-700"
          >
            返回首页
          </Link>
        </>
      )}
    </div>
  );
}
