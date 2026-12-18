# xueins.com 网站待办清单

> 生成时间：2026-12-16  
> 范围：线上站点 + 本地仓库 + 生产接口探针  
> 标记：`[x]` 已核实完成；`[ ]` 待处理；“待确认”表示无法从本地或公开接口验证。

## 一、已经确认完成的部分

- [x] 站点已上线，HTTPS 正常，证书有效期至 2027-02-21；`http://` 与 `www.` 均 301 跳转到 `https://xueins.com`。
- [x] 页脚已有 ICP 备案号及工信部链接。
- [x] 本地 `npm run build` 通过，TypeScript 类型检查无报错，Git 工作区干净。
- [x] `robots.txt`、`sitemap.xml`、`llms.txt`、站点/文章/FAQ 结构化数据均已接入。
- [x] sitemap 当前包含 13 个 URL；内容库 3 篇知识 + 4 篇新闻，日期集中在 2026-12-08 ~ 2026-12-15。
- [x] 咨询与申诉表单、IG/IP 诊断、简单 IP 额度、免费 Reels 钩子生成器、后台发布/删除文章均已实现。

## 二、P0：今天先确认（安全 / 数据 / 线索）

### 1. 替换生产密钥，并去掉源码里的默认口令

- [ ] 确认线上 `ADMIN_PASSWORD`、`AUTH_SECRET`、`CRON_SECRET` 都不是占位值。
- [ ] 本地 `.env.local` 目前仍是 `change_me...` 占位值；如线上也沿用，管理后台和定时抓取接口可被直接访问。
- [ ] 源码里存在硬编码兜底口令（未配置环境变量时会生效）：
  - `src/app/api/admin/articles/route.ts:31`
  - `src/app/api/admin/publish/route.ts:8`
  - `src/app/api/admin/generate/route.ts:7`
  - `src/app/api/admin/fetch-news/route.ts:8-9`
  - `src/lib/auth.ts:37`
- [ ] 改成随机长字符串后重启/重新部署，再实际验证旧口令已失效。
- [ ] 删除代码中的兜底值，缺配置时直接拒绝启动或拒绝请求。

### 2. 修复“未配置 AI Key 也能发布演示文章”的问题

- [x] 线上实测：`/api/admin/status` 返回 `llm.configured=false`、`image.configured=false`。
- [ ] 在后台配置 `LLM_API_KEY`、`IMAGE_API_KEY`（或明确决定不启用生图）。
- [ ] 未配置 LLM 时，“一键抓取海外热门 INS 新闻”目前仍会自动发布演示模板文章；应改为禁止发布或只生成草稿。
- [ ] 后台“演示草稿”严禁进入生产内容；建议加一道“人工确认后再发布”的强制门。
- [ ] 自动抓取到的稿件建议先进入草稿区，人工审核后发布。

### 3. 确认 SMTP 真能收到咨询/申诉工单

- [ ] 本地 `SMTP_USER` / `SMTP_PASS` 为空。线上是否配置需要登录生产服务器确认。
- [ ] 未配置 SMTP 时，接口会返回成功但内容只打印到服务器日志（`delivered: false, mode: "dev-logged"`），前端仍显示“已发送成功”。
- [ ] 配置 SMTP 后，分别从 `/consulting` 和 `/support/appeal` 提交一条测试工单，确认真实收到。
- [ ] 前端改为必须检查接口的 `delivered === true` 才提示成功；失败时要显示明确错误。
- [ ] 建议给客户自动回执，或至少在后台保留最近提交记录，避免线索丢失。

### 4. 管理后台接口加固

- [ ] `GET /api/admin/articles` 目前无需密码即可读取文章列表（虽只含标题/slug/日期，仍不应公开）。
- [ ] 管理密码按次放在请求体中传输，没有后台登录态；密码错误也没有尝试次数限制。
- [ ] 建议改为服务端校验的 admin session + 登录限流；可选：增加 CSRF 校验、操作日志。
- [ ] 后台发布走的是“密码 + JSON”，部署到公网后建议把管理路径再加一层访问限制（如 Nginx 白名单/基础认证）。

## 三、P1：本周处理（核心体验与获客）

### 5. IG 账号“深度诊断”目前是固定规则，不是真诊断

- [x] `diagnoseIgAccount` 未抓取真实 Instagram 数据，也未调用大模型；`niche`、`painPoint` 没有参与计算。
- [x] 结果几乎只由平均播放量是否低于 500 决定，但展示出来的是很具体的 Bio/内容/转化结论。
- [ ] 暂时无法接真实数据的话，先改成“基础自测/演示诊断”，并让用户填写更多自述信息，避免给出看似精准的假结论。
- [ ] 接真实抓取 + LLM 分析（Apify/RapidAPI 等），并明确数据来源、时效和免责声明。
- [ ] 对“3 秒扫描动画”与真实耗时对齐，避免显得像真实抓取。

### 6. 移动端没有导航入口

- [x] `src/components/Navbar.tsx:68` 导航在小屏完全隐藏，且没有汉堡菜单。
- [ ] 增加移动端菜单（含首页、诊断工具、知识库、新闻、课程、咨询、登录）。
- [ ] 在 375px / 390px 宽度下实测跳转与登录状态显示。

### 7. 新闻详情页没有独立 SEO 元信息

- [x] 线上新闻详情页的 `<title>` 与描述仍是首页默认值；`src/app/news/[slug]/page.tsx` 缺少 `generateMetadata`.
- [ ] 按知识库详情页的方式补上标题、摘要、canonical、Open Graph。
- [ ] 同步检查站点首页、课程页、咨询页、工具页的 canonical 与分享卡片。

### 8. 品牌素材与分享卡片缺失

- [x] `/favicon.ico` 返回 404；`public/` 下没有 favicon、logo、默认分享图。
- [x] 首页 HTML 目前没有 `og:*`、`twitter:*`、`canonical` 标签。
- [ ] 准备 favicon、apple-touch-icon、品牌默认 OG 图（1200×630）。
- [ ] 在根 layout 补齐 Open Graph / Twitter Card 默认值，并为文章页输出封面图。
- [ ] 7 篇文章目前都没有封面图；建议至少给重点文章补图。

### 9. IP 检测的交叉数据源没有配齐

- [x] 线上实测只用到：IPQC 纯净度、IPQC 真住宅四关、IPQC 黑名单、ProxyCheck.io、ip-api.com。
- [x] `ABUSEIPDB_KEY`、`IPQS_KEY`、`IPINFO_TOKEN` 本次线上实测未参与计分（可能未配置或接口调用失败；本地也为空）。
- [ ] 按 `.env.example` 配置这三个 Key，重启后复测 `sourcesUsed`。
- [ ] 若决定暂不配置，应在页面上说明“当前仅使用基础数据源”，不要暗示已完成多源交叉评估。

### 10. 注册即无限次检测，存在刷量与成本风险

- [ ] 任意邮箱可注册，无邮箱验证、无密码重置、无限流；登录后显示“不限次检测”。
- [ ] 建议：邮箱验证 + 每账号每日上限 + 登录/注册限流。
- [ ] 当前 IP 额度取 `X-Forwarded-For` 第一段，可被伪造；建议在 Nginx 正确设置真实 IP，只信任代理链。
- [ ] 登录 Cookie 目前缺少 `Secure`；会话 token 没有服务端过期/吊销机制，建议补上。
- [ ] `data/users.json` 依赖挂载卷，需纳入备份；访问量增长后建议迁移数据库。

### 11. 埋点与站长平台验证

- [x] 代码中未发现统计或站长验证代码。
- [ ] 接入统计（百度统计 / Umami / Plausible / GA4，按目标市场选择）。
- [ ] 完成 Google Search Console、Bing Webmaster、百度站长验证并提交 sitemap。
- [ ] 给咨询提交、诊断发起/完成、复制钩子等关键动作加转化事件。
- [ ] 配置 404 监控与入口页数据，作为后续内容选题依据。

## 四、P2：持续运营与加固

- [ ] 内容节奏：目前仅 7 篇文章，建议确定更新频率，并补“起号/Reels/询盘/申诉”主题的内链矩阵。
- [ ] 自动新闻抓取目前只有按钮，没有真正的定时任务；如需自动更新，配置服务器 cron 调用 `POST /api/admin/fetch-news`（带 `x-cron-secret`）。
- [ ] 当前新闻源只有 2 个英文 RSS，建议补充官方来源和中文行业来源，并加人工审核。
- [ ] 表单增加防垃圾措施（蜜罐、频率限制、Turnstile/reCAPTCHA 任选）。
- [ ] 增加隐私政策 / 服务条款页，说明表单、账号、Cookie 数据用途；咨询表单加勾选同意。
- [ ] 课程页目前只进入咨询表单，没有在线支付/订单交付；若计划线上直接成交，需要补支付、订单、课程交付流程。
- [ ] Nginx/Next 增加安全响应头（HSTS、X-Content-Type-Options、Referrer-Policy、CSP）并移除 `X-Powered-By`。
- [ ] 确认 SSL 自动续期（当前证书 2027-02-21 到期），配置 `data/`、`content/`、`public/uploads/` 定期备份。
- [ ] 增加部署后冒烟检查项：首页、文章页、/admin、诊断接口、咨询表单、sitemap。
- [ ] 可选：`llms.txt` 定期补充最新文章链接；文章图片改用优化组件；详情页可考虑 ISR 缓存。

## 五、建议执行顺序

1. 先确认并轮换生产密钥 → 删除默认口令 → 验证后台与定时接口。
2. 配置 AI Key，或关闭演示文章发布；配置 SMTP 并真实发信验证。
3. 修新闻详情 SEO 元信息 + 补 favicon/OG + 加移动端导航。
4. 调整 IG 诊断的表述/接入真实数据；配齐 IP 数据源。
5. 再补统计、站长验证、隐私条款和内容封面。

## 六、本次检查的实测依据

- `https://xueins.com` 返回 200；`www.` 与 `http://` 均 301 到 HTTPS；证书由 Let's Encrypt 签发，有效期 2026-11-23 ~ 2027-02-21。
- `https://xueins.com/api/admin/status`：`llm.configured=false`，`image.configured=false`。
- `https://xueins.com/favicon.ico`：HTTP 404。
- 新闻详情页 HTML 中没有独立的 article title/description，仅输出根 layout 的站点描述。
- `POST /api/diagnose/ip` 实测 `sourcesUsed` 仅 5 个来源，缺 AbuseIPDB / IPQS / IPinfo。
- 本地 `npm run build` 成功（Next 构建流程包含类型检查）。
