# 大头哥讲ins（xueins.com）生产级官网代码包

基于 **Next.js 14 (App Router) + TypeScript + Tailwind CSS** 构建，专为已备案域名 `xueins.com`（阿里云）与 SEO / GEO 收录优化。

## 核心功能清单
1. **6+1 页面架构**：首页、诊断工具、实战知识库、INS行业新闻、系统课程、深度咨询 + 隐藏深层子页 `/support/appeal`（账号异常申诉与救援支持）。
2. **双模式严格隔离诊断台**：跨境网络环境合规评估（实时 IP 情报接口）+ IG 账号深度诊断与优化（Apify 抓取公开主页与近期内容，再由大模型生成内容说明、诊断和建议方向）。
3. **双轨内容管理 + AI 洗稿生图后台（`/admin`）**：
   - 支持粘贴任意外部文章链接或原始文字，自动抓取正文、强制打乱结构重写为大头哥实战口吻的 **SEO 高权重标题 + GEO 友好正文 + 文末 FAQ**，并调用 AI 生成封面图；
   - 同时支持直接上传 `.md` 文件发布，所有文章以标准 Markdown 存储在 `content/` 目录，零数据库维护成本。
4. **全站零二维码直连发信**：深度咨询与隐藏申诉工单通过 SMTP 直接发送至 `xiaommu05@gmail.com`。

## 本地快速启动与预览
```bash
npm install
cp .env.example .env.local
# 在 .env.local 中填入 ADMIN_PASSWORD、LLM_API_KEY、APIFY_TOKEN 等
npm run dev
```
访问：
- 官网首页：`http://localhost:3000`
- AI 洗稿与内容管理后台：`http://localhost:3000/admin`
- 隐藏申诉页：`http://localhost:3000/support/appeal`

## 阿里云一键上线（Docker）
```bash
cp .env.example .env
# 编辑 .env 填入真实环境变量
docker compose up -d --build
```
配合 `nginx/xueins.com.conf` 配置 HTTPS 反向代理即可正式上线至 `https://xueins.com`。
