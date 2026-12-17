"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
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
  const [limit, setLimit] = useState<number>(5);
  const [user, setUser] = useState<{ email: string } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const syncAuthAndQuota = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        if (typeof data.quota?.remaining === "number") {
          setRemaining(data.quota.remaining);
        }
        if (typeof data.quota?.limit === "number") {
          setLimit(data.quota.limit);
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

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.dispatchEvent(new Event("xueins-auth-change"));
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white">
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
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    active
                      ? "bg-[#EEF4FF] text-cobalt"
                      : "text-slate-600 hover:bg-slate-50 hover:text-obsidian"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label={mobileOpen ? "关闭导航菜单" : "打开导航菜单"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              onClick={() => setMobileOpen((open) => !open)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 text-slate-700 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-cobalt hover:text-cobalt md:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-cobalt sm:inline">
                  已登录 · 今日剩余 <span className="font-bold tabular-nums">{remaining}/{limit}</span>
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-lg border border-slate-200/80 px-3 py-1.5 text-xs font-medium text-slate-600 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-cobalt/30 hover:text-obsidian"
                >
                  退出
                </button>
              </div>
            ) : (
              <>
                <Link
                  href="/tools"
                  className="hidden rounded-full border border-slate-200/80 bg-velvet px-3 py-1.5 text-xs font-medium text-slate-700 tabular-nums transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-cobalt/30 sm:inline-block"
                >
                  今日免费 <span className="font-bold text-cobalt">{remaining}/{limit}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className="rounded-lg bg-cobalt px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_10px_24px_-14px_rgba(30,78,216,0.95)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-blue-700"
                >
                  登录 / 注册
                </button>
              </>
            )}
          </div>
        </div>

        {mobileOpen && (
          <div id="mobile-nav" className="border-t border-slate-200 bg-white md:hidden">
            <nav aria-label="移动端导航" className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
              <div className="grid gap-1">
                {NAV_ITEMS.map((item) => {
                  const active =
                    item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        active
                          ? "bg-[#EEF4FF] text-cobalt"
                          : "text-slate-600 hover:bg-slate-50 hover:text-obsidian"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
              {user ? (
                <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-velvet px-3 py-2.5 text-sm text-slate-700">
                  <span>
                    已登录 · 今日剩余 <span className="font-bold text-cobalt tabular-nums">{remaining}/{limit}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void logout();
                    }}
                    className="rounded-md border border-slate-200/80 bg-white px-2.5 py-1 text-xs font-medium text-slate-600"
                  >
                    退出
                  </button>
                </div>
              ) : (
                <Link
                  href="/tools"
                  onClick={() => setMobileOpen(false)}
                  className="mt-2 block rounded-lg border border-slate-200/80 bg-velvet px-3 py-2.5 text-sm font-medium text-slate-700 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                >
                  今日免费检测 <span className="font-bold text-cobalt">{remaining}/{limit}</span>
                </Link>
              )}
            </nav>
          </div>
        )}
      </header>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={syncAuthAndQuota}
      />
    </>
  );
}
