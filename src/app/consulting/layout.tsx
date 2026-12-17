import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Instagram 深度咨询：外贸与跨境增长陪跑 | 大头哥讲ins",
  description:
    "提交外贸与跨境 Instagram 自然流定制咨询工单，获取账号定位、Reels 内容和私信询盘转化的深度评估。",
  path: "/consulting",
});

export default function ConsultingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
