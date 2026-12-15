"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import AuthModal from "./AuthModal";

const NAV_ITEMS = [
  { href: "/", label: "首页" },
  { href: "/tools", label: "诊断工具" },
  { href: "/knowledge", label: "实战知识库" },
  { href: "/news", label: "INS行业新闻" },
  { href: "/courses", label: "系统课程" },
  { href: "/consulting", label: "深度咨询" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [remaining, setRemaining] = useState<number>(5);
  const [user, setUser] = useState<{ email: string } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  const syncAuthAndQuota = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        if (typeof data.quota?.remaining === "number") {
          setRemaining(data.quota.remaining);
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    syncAuthAndQuota();
    const handler = () => syncAuthAndQuota();
    window.addEventListener("xueins-auth-change", handler);
    window.addEventListener("xueins-quota-change", handler);
    return () => {
      window.removeEventListener("xueins-auth-change", handler);
      window.removeEventListener("xueins-quota-change", handler);
    };
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.dispatchEvent(new Event("xueins-auth-change"));
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-obsidian text-xs font-bold tracking-tight text-white">
              IG
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-obsidian">大头哥讲ins</span>
              <span className="text-[11px] text-slate-500">xueins.com</span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-slate-100 text-cobalt"
                      : "text-slate-600 hover:bg-slate-50 hover:text-obsidian"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-cobalt sm:inline">
                  已登录 · 不限次检测
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-obsidian"
                >
                  退出
                </button>
              </div>
            ) : (
              <>
                <Link
                  href="/tools"
                  className="hidden rounded-full border border-slate-200 bg-velvet px-3 py-1.5 text-xs font-medium text-slate-700 tabular-nums sm:inline-block"
                >
                  今日免费 <span className="font-bold text-cobalt">{remaining}/5</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className="rounded-lg bg-obsidian px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-cobalt"
                >
                  登录 / 注册
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={syncAuthAndQuota}
      />
    </>
  );
}
