import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "跨境网络环境诊断与 IG 账号评估工具 | 大头哥讲ins",
  description:
    "免费使用 IP 纯净度评估、IG 账号深度诊断与 Reels 黄金 3 秒钩子生成器，快速定位跨境网络与账号内容卡点。",
  path: "/tools",
});

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
