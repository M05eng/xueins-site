import type { Metadata } from "next";
import "./globals.css";
import "./fonts.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ReadingProgress from "@/components/ReadingProgress";
import ToastProvider from "@/components/ToastProvider";
import SiteAnalytics from "@/components/SiteAnalytics";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  DEFAULT_OG_IMAGE,
  serializeJsonLd,
  siteStructuredData,
} from "@/lib/seo";

const siteVerification: NonNullable<Metadata["verification"]> = {};
if (process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION) {
  siteVerification.google = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
}
const otherVerification: Record<string, string> = {};
if (process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION) {
  otherVerification["msvalidate.01"] = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;
}
if (process.env.NEXT_PUBLIC_BAIDU_SITE_VERIFICATION) {
  otherVerification["baidu-site-verification"] =
    process.env.NEXT_PUBLIC_BAIDU_SITE_VERIFICATION;
}
if (Object.keys(otherVerification).length > 0) {
  siteVerification.other = otherVerification;
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "大头哥讲ins：Instagram 自然流实战手册 | xueins.com",
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: "大头哥讲ins：Instagram 自然流实战手册",
    description: SITE_DESCRIPTION,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "大头哥讲ins：Instagram 自然流实战手册",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "大头哥讲ins：Instagram 自然流实战手册",
    description: SITE_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  ...(Object.keys(siteVerification).length > 0
    ? { verification: siteVerification }
    : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="flex min-h-screen flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteStructuredData) }}
        />
        <SiteAnalytics />
        <ToastProvider>
          <ReadingProgress />
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}
