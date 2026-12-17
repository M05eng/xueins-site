"use client";

import { useEffect, useState } from "react";
import { useToast } from "./ToastProvider";

type FieldKey = "email" | "password";

function validateField(field: FieldKey, rawValue: string) {
  const value = rawValue.trim();
  if (field === "email") {
    if (!value) return "请填写邮箱地址";
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "邮箱格式不正确";
  }
  return value.length >= 6 ? "" : "密码至少需要 6 位";
}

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
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [touched, setTouched] = useState<Record<FieldKey, boolean>>({
    email: false,
    password: false,
  });
  const [pendingEmail, setPendingEmail] = useState("");
  const [verificationEmailSent, setVerificationEmailSent] = useState(true);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (!open) return;
    setError("");
    setErrors({});
    setTouched({ email: false, password: false });
    setPendingEmail("");
    setVerificationEmailSent(true);
    setNeedsVerification(false);
  }, [open]);

  if (!open) return null;

  const switchTab = (nextTab: "login" | "register") => {
    setTab(nextTab);
    setError("");
    setErrors({});
    setTouched({ email: false, password: false });
    setPendingEmail("");
    setNeedsVerification(false);
  };

  const updateField = (field: FieldKey, value: string, setter: (value: string) => void) => {
    setter(value);
    if (field === "email") setNeedsVerification(false);
    if (touched[field]) {
      setErrors((previous) => ({ ...previous, [field]: validateField(field, value) }));
    }
  };

  const touchField = (field: FieldKey, value: string) => {
    setTouched((previous) => ({ ...previous, [field]: true }));
    setErrors((previous) => ({ ...previous, [field]: validateField(field, value) }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors = {
      email: validateField("email", email),
      password: validateField("password", password),
    };
    setTouched({ email: true, password: true });
    setErrors(nextErrors);

    if (nextErrors.email || nextErrors.password) {
      showToast("请检查表单中的提示后再操作", "error");
      return;
    }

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
      if (!res.ok) {
        if (res.status === 403 && data.code === "EMAIL_NOT_VERIFIED") {
          setNeedsVerification(true);
        }
        throw new Error(data.error || "操作失败");
      }

      if (tab === "register" && data.needsVerification) {
        setPendingEmail(data.email || email.trim().toLowerCase());
        setVerificationEmailSent(data.emailSent !== false);
        setPassword("");
        setError("");
        showToast(
          data.emailSent === false
            ? "账号已创建，但验证邮件发送失败，请稍后重试"
            : "验证邮件已发送，请查收",
          data.emailSent === false ? "error" : "success"
        );
        return;
      }

      window.dispatchEvent(new Event("xueins-auth-change"));
      showToast("登录成功", "success");
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "操作失败";
      setError(message);
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  };

  const resendVerification = async () => {
    const target = (pendingEmail || email).trim().toLowerCase();
    if (!target) {
      const message = "请先填写邮箱地址";
      setError(message);
      showToast(message, "error");
      return;
    }
    setResending(true);
    setError("");
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: target }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "发送失败，请稍后重试");
      if (pendingEmail) setVerificationEmailSent(true);
      showToast("验证邮件已重新发送，请查收", "success");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "发送失败，请稍后重试";
      setError(message);
      showToast(message, "error");
    } finally {
      setResending(false);
    }
  };

  const backToLogin = () => {
    setPendingEmail("");
    setNeedsVerification(false);
    setError("");
    setErrors({});
    setTouched({ email: false, password: false });
    setTab("login");
  };

  const title = pendingEmail
    ? "请查收验证邮件"
    : tab === "register"
      ? "免费注册"
      : "登录大头哥讲ins";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 text-obsidian shadow-[0_32px_100px_-30px_rgba(0,0,0,0.65)]">
        <div className="flex items-center justify-between">
          <h3 id="auth-modal-title" className="text-lg font-bold">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="rounded-lg px-2 py-1 text-sm text-slate-400 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-slate-100 hover:text-obsidian"
          >
            ✕
          </button>
        </div>

        {reason && (
          <p className="mt-2 rounded-lg border border-blue-100/80 bg-blue-50/90 p-3 text-xs leading-relaxed text-cobalt">
            {reason}
          </p>
        )}

        {pendingEmail ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-blue-100/80 bg-blue-50/90 p-4 text-sm leading-6 text-slate-700">
              验证邮件已发送至{" "}
              <strong className="break-all text-obsidian">{pendingEmail}</strong>。
              请打开邮件并点击验证链接。验证成功后会自动登录，并解锁账号检测额度。
            </div>
            {!verificationEmailSent && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                账号已经创建，但刚才的验证邮件没有发送成功。请点击下方按钮重试，或稍后再试。
              </p>
            )}
            <p className="text-xs leading-5 text-slate-500">
              没有收到？请检查垃圾邮件箱或广告邮件文件夹。验证链接 24 小时内有效。
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void resendVerification()}
                disabled={resending}
                className="flex-1 rounded-xl border border-cobalt/30 bg-blue-50/60 px-4 py-2.5 text-sm font-semibold text-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-blue-100/70 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {resending ? "发送中..." : "重新发送验证邮件"}
              </button>
              <button
                type="button"
                onClick={backToLogin}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-cobalt/30 hover:text-obsidian"
              >
                返回登录
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 rounded-xl bg-velvet p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => switchTab("register")}
                aria-pressed={tab === "register"}
                className={`rounded-lg py-2 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  tab === "register" ? "bg-white text-obsidian shadow-sm" : "text-slate-500 hover:text-obsidian"
                }`}
              >
                免费注册
              </button>
              <button
                type="button"
                onClick={() => switchTab("login")}
                aria-pressed={tab === "login"}
                className={`rounded-lg py-2 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  tab === "login" ? "bg-white text-obsidian shadow-sm" : "text-slate-500 hover:text-obsidian"
                }`}
              >
                已有账号登录
              </button>
            </div>

            <form noValidate onSubmit={submit} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-obsidian">
                  邮箱地址
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => updateField("email", e.target.value, setEmail)}
                  onBlur={() => touchField("email", email)}
                  placeholder="name@example.com"
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "auth-email-error" : undefined}
                  className={`mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] placeholder:text-slate-400 focus:border-cobalt ${
                    errors.email ? "border-rose-300 focus:border-rose-400" : "border-slate-300"
                  }`}
                />
                {errors.email && (
                  <p id="auth-email-error" className="mt-1.5 text-[11px] leading-5 text-rose-600">
                    {errors.email}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-obsidian">
                  密码（至少 6 位）
                </label>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => updateField("password", e.target.value, setPassword)}
                  onBlur={() => touchField("password", password)}
                  placeholder="请输入密码"
                  autoComplete={tab === "login" ? "current-password" : "new-password"}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "auth-password-error" : undefined}
                  className={`mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] placeholder:text-slate-400 focus:border-cobalt ${
                    errors.password ? "border-rose-300 focus:border-rose-400" : "border-slate-300"
                  }`}
                />
                {errors.password && (
                  <p id="auth-password-error" className="mt-1.5 text-[11px] leading-5 text-rose-600">
                    {errors.password}
                  </p>
                )}
              </div>

              {error && (
                <p role="alert" className="text-xs leading-5 text-rose-600">
                  {error}
                </p>
              )}

              {needsVerification && (
                <button
                  type="button"
                  onClick={() => void resendVerification()}
                  disabled={resending}
                  className="w-full rounded-xl border border-cobalt/30 bg-blue-50/60 px-4 py-2.5 text-sm font-semibold text-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-blue-100/70 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {resending ? "发送中..." : "重新发送验证邮件"}
                </button>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-cobalt py-2.5 text-sm font-semibold text-white shadow-[0_14px_30px_-20px_rgba(30,78,216,0.95)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "处理中..."
                  : tab === "register"
                    ? "注册并发送验证邮件"
                    : "登录"}
              </button>

              {tab === "login" && (
                <p className="text-right text-xs">
                  <a
                    href="/forgot-password"
                    onClick={onClose}
                    className="font-medium text-cobalt hover:text-blue-700"
                  >
                    忘记密码？
                  </a>
                </p>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
}
