import Link from "next/link";
import {
  CONTACT_EMAIL,
  DOUYIN_PROFILE_URL,
  XIAOHONGSHU_PROFILE_URL,
} from "@/lib/seo";

const socialLinks = [
  {
    label: "抖音",
    handle: "@大头哥讲ins",
    href: DOUYIN_PROFILE_URL,
  },
  {
    label: "小红书",
    handle: "@12点上线大头哥",
    href: XIAOHONGSHU_PROFILE_URL,
  },
];

const footerLinkClass =
  "transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-white";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-obsidian text-slate-400">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <div className="text-base font-bold text-white">大头哥讲ins</div>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            专注外贸工厂、跨境电商与个人创业者的 Instagram 自然流实战手册。不讲虚理论，不承诺一夜爆粉。
          </p>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">核心栏目</div>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li><Link href="/tools" className={footerLinkClass}>诊断工具台</Link></li>
            <li><Link href="/knowledge" className={footerLinkClass}>实战知识库</Link></li>
            <li><Link href="/news" className={footerLinkClass}>INS 行业新闻</Link></li>
            <li><Link href="/courses" className={footerLinkClass}>系统课程体系</Link></li>
          </ul>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">商务与咨询</div>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li><Link href="/consulting" className={footerLinkClass}>企业深度定制咨询</Link></li>
            <li>联系邮箱：<span className="font-mono text-slate-300">{CONTACT_EMAIL}</span></li>
            <li className="text-xs text-slate-500">全站无二维码，所有咨询通过工单直达邮箱</li>
          </ul>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">专项支持</div>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li>
              <Link href="/support/appeal" className="text-slate-400 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-white">
                账号异常申诉与救援支持 →
              </Link>
            </li>
            <li className="text-xs text-slate-500">
              独立第三方运营咨询，绝不索要密码、验证码或 Cookie
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              官方社媒
            </span>
            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer me"
                className="group inline-flex items-center gap-2 text-slate-400 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-white"
              >
                {social.label}
                <span className="font-mono text-slate-500 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:text-slate-300">
                  {social.handle}
                </span>
                <span aria-hidden="true" className="text-slate-600 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                  ↗
                </span>
              </a>
            ))}
          </div>
          <div className="text-xs text-slate-500">
            © {new Date().getFullYear()} 大头哥讲ins · xueins.com · 保留所有权利
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-4 text-center text-xs text-slate-500">
          <a
            href="https://beian.miit.gov.cn/"
            target="_blank"
            rel="noopener noreferrer me"
            className="transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-slate-300"
          >
            粤ICP备2025410929号
          </a>
        </div>
      </div>
    </footer>
  );
}
