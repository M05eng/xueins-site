import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ReadingProgress from "@/components/ReadingProgress";

export const metadata: Metadata = {
  title: "大头哥讲ins：Instagram 自然流实战手册 | xueins.com",
  description:
    "面向外贸工厂、跨境电商与个人创业者。不讲虚理论，不承诺一夜爆粉。这里有持续更新的一线起号、养号与 Reels 运营笔记，以及免费的账号与网络环境自检工具。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="flex min-h-screen flex-col">
        <ReadingProgress />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
