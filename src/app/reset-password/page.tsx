import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/seo";
import ResetPasswordForm from "./ResetPasswordForm";

export const metadata: Metadata = {
  title: `重置密码 | ${SITE_NAME}`,
  description: "设置大头哥讲ins账号的新密码。",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <div className="bg-velvet py-16 sm:py-20">
      <div className="mx-auto max-w-md px-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cobalt">
            <span className="h-px w-6 bg-cobalt/50" />
            Set a new password
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-obsidian">设置新密码</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            请输入新的登录密码。设置成功后你会自动登录，旧会话会被注销。
          </p>
          <ResetPasswordForm />
        </div>
      </div>
    </div>
  );
}
