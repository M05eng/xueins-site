"use client";

import { useState } from "react";

export default function AuthModal({
  open,
  onClose,
  onSuccess,
  reason,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  reason?: string;
}) {
  const [tab, setTab] = useState<"login" | "register">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const endpoint = tab === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "操作失败");
      window.dispatchEvent(new Event("xueins-auth-change"));
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "操作失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-obsidian shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">
            {tab === "register" ? "免费注册解锁检测额度" : "登录大头哥讲ins"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-slate-100 hover:text-obsidian"
          >
            ✕
          </button>
        </div>

        {reason && (
          <p className="mt-2 rounded-lg bg-blue-50 p-3 text-xs leading-relaxed text-cobalt">
            {reason}
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 rounded-xl bg-velvet p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => { setTab("register"); setError(""); }}
            className={`rounded-lg py-2 ${tab === "register" ? "bg-white text-obsidian shadow-sm" : "text-slate-500"}`}
          >
            免费注册
          </button>
          <button
            type="button"
            onClick={() => { setTab("login"); setError(""); }}
            className={`rounded-lg py-2 ${tab === "login" ? "bg-white text-obsidian shadow-sm" : "text-slate-500"}`}
          >
            已有账号登录
          </button>
        </div>

        <form onSubmit={submit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-obsidian">邮箱地址</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-cobalt"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-obsidian">密码（至少 6 位）</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入密码"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-cobalt"
            />
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-cobalt py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? "处理中..." : tab === "register" ? "立即注册并解锁检测" : "登录"}
          </button>
        </form>
      </div>
    </div>
  );
}
