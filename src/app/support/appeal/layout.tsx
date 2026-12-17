import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Instagram 账号异常申诉与救援支持 | 大头哥讲ins",
  description:
    "针对 Instagram 180 天暂停、账号停用、被盗、2FA 丢失及 BM 受限等异常，提供合规排查与申诉方案评估。",
  path: "/support/appeal",
});

export default function AppealLayout({ children }: { children: React.ReactNode }) {
  return children;
}
