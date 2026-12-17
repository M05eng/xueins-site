import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Instagram 系统课程：自然流起号与私信询盘 | 大头哥讲ins",
  description:
    "按当前阶段选择 Instagram 自然流课程：从网络环境与账号自检，到系统起号和一对一实战陪跑。",
  path: "/courses",
});

export default function CoursesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
