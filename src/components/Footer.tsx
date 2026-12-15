import Link from "next/link";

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
            <li><Link href="/tools" className="hover:text-white">诊断工具台</Link></li>
            <li><Link href="/knowledge" className="hover:text-white">实战知识库</Link></li>
            <li><Link href="/news" className="hover:text-white">INS 行业新闻</Link></li>
            <li><Link href="/courses" className="hover:text-white">系统课程体系</Link></li>
          </ul>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">商务与咨询</div>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li><Link href="/consulting" className="hover:text-white">企业深度定制咨询</Link></li>
            <li>联系邮箱：<span className="font-mono text-slate-300">lixiaomeng05@gmail.com</span></li>
            <li className="text-xs text-slate-500">全站无二维码，所有咨询通过工单直达邮箱</li>
          </ul>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">专项支持</div>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li>
              <Link href="/support/appeal" className="text-slate-400 hover:text-white">
                账号异常申诉与救援支持 →
              </Link>
            </li>
            <li className="text-xs text-slate-500">
              独立第三方运营咨询，绝不索要密码、验证码或 Cookie
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        <div>© {new Date().getFullYear()} 大头哥讲ins · xueins.com · 保留所有权利</div>
        <div className="mt-2">
          <a
            href="https://beian.miit.gov.cn/"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-slate-300"
          >
            粤ICP备2025410929号
          </a>
        </div>
      </div>
    </footer>
  );
}
