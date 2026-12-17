import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/seo";
import VerifyEmailClient from "./VerifyEmailClient";

export const metadata: Metadata = {
  title: `验证邮箱 | ${SITE_NAME}`,
  description: "验证大头哥讲ins账号邮箱。",
  robots: { index: false, follow: false },
};

export default function VerifyEmailPage() {
  return (
    <div className="bg-velvet py-16 sm:py-20">
      <div className="mx-auto max-w-md px-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cobalt">
            <span className="h-px w-6 bg-cobalt/50" />
            Verify email
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-obsidian">验证邮箱</h1>
          <VerifyEmailClient />
        </div>
      </div>
    </div>
  );
}
