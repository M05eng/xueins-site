import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/seo";
import ForgotPasswordForm from "./ForgotPasswordForm";

export const metadata: Metadata = {
  title: `找回密码 | ${SITE_NAME}`,
  description: "通过注册邮箱申请重置大头哥讲ins账号密码。",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <div className="bg-velvet py-16 sm:py-20">
      <div className="mx-auto max-w-md px-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cobalt">
            <span className="h-px w-6 bg-cobalt/50" />
            Account recovery
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-obsidian">找回密码</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            输入注册时使用的邮箱，我们会发送一条重置密码链接。邮件中的链接 30 分钟内有效。
          </p>
          <ForgotPasswordForm />
        </div>
      </div>
    </div>
  );
}
