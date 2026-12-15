import * as cheerio from "cheerio";
import fs from "fs";
import path from "path";

export interface GeneratedArticleDraft {
  title: string;
  slug: string;
  category: string;
  date?: string;
  summary: string;
  readTime: string;
  content: string;
  datougeTake: string;
  faqs: { q: string; a: string }[];
  imagePrompt: string;
  coverImage?: string;
}

export async function fetchUrlText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    },
  });
  if (!res.ok) throw new Error(`抓取链接失败 (HTTP ${res.status})`);
  const html = await res.text();
  const $ = cheerio.load(html);
  $("script, style, nav, footer, header, iframe, noscript, aside").remove();
  const title = $("title").text().trim();
  const paragraphs = $("h1, h2, h3, p, li")
    .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
    .get()
    .filter((t) => t.length > 15);
  return `【原标题】${title}\n\n${paragraphs.slice(0, 60).join("\n")}`.slice(0, 10000);
}

export async function rewriteForSeoGeo(params: {
  rawText: string;
  sourceUrl?: string;
  targetType: "knowledge" | "news";
}): Promise<GeneratedArticleDraft> {
  const apiKey = process.env.LLM_API_KEY;
  const baseUrl = (process.env.LLM_BASE_URL || "https://api.deepseek.com/v1").replace(/\/$/, "");
  const model = process.env.LLM_MODEL || "deepseek-chat";

  if (!apiKey) {
    // Deterministic preview fallback when LLM_API_KEY is not yet configured
    const snippet = params.rawText.replace(/\s+/g, " ").slice(0, 120);
    return {
      title:
        params.targetType === "knowledge"
          ? "Instagram 自然流破局：如何解决新号 200 播放与精准获客卡点"
          : "INS 行业速递：Instagram Reels 推荐机制最新变化与外贸实操应对",
      slug: `datouge-${Date.now().toString(36)}`,
      category: params.targetType === "knowledge" ? "Reels与算法" : "算法动态",
      summary: "【未配置 LLM_API_KEY 演示模式】大头哥讲ins 已提取素材核心并生成标准 SEO/GEO 结构，在 .env 中填入 DeepSeek/通义千问 Key 即可启用真实深度洗稿。",
      readTime: "4 分钟",
      content: `## 核心背景与底层逻辑\n\n基于提取素材（${snippet}...），大头哥帮你把冗长的原话打乱重构为可直接落地的实战框架。\n\n## 外贸与跨境卖家最容易踩的 3 个坑\n\n1. **只看播放量不看精准度**：泛流量再高，没有海外买家私信询盘都是无效曝光。\n2. **前 3 秒节奏拖沓**：Reels 完播率决定系统是否给第二波推流，必须开门见山展示产品痛点或工厂实景。\n3. **主页承接断层**：Bio 没有写清主营产品、MOQ 和明确 CTA，导致访客看完直接划走。\n\n## 一步步落地的执行动作\n\n- 先用首页诊断台检查网络环境与账号基础健康度；\n- 连续 7 天保持同一垂直赛道实拍内容输出；\n- 在每条 Reels 结尾引导评论关键词触发私信沟通。`,
      datougeTake: "大头哥讲ins 不讲虚理论：先把前 3 秒画面和主页 Bio 改顺，比盲目买粉或投广告管用十倍。",
      faqs: [
        {
          q: "为什么我的 Instagram Reels 总是卡在 200 播放？",
          a: "通常是因为前 3 秒留存率低、画面搬运查重，或者网络环境不稳定导致系统未推入下一级流量池。大头哥讲ins 建议先逐项排查这三点。",
        },
        {
          q: "外贸工厂做 Instagram 自然流需要每天发几条？",
          a: "重质不重量。前期建议每周稳定发布 3-4 条高信息密度的工厂实拍或产品测试 Reels。",
        },
      ],
      imagePrompt:
        "Minimalist editorial photography, obsidian dark desk with clean architectural lighting, subtle cobalt blue accent, professional B2B social media analytics workspace, ultra clean, no text",
    };
  }

  const systemPrompt = `你是「大头哥讲ins」的首席内容主编，专注 Instagram 自然流运营、外贸工厂与跨境电商海外获客。
你的任务是将用户提供的外部链接正文或原始素材，**彻底打乱原有段落结构、提炼核心事实后完全重新编写**（严禁直接照搬原句或保留原文结构，确保 100% 原创洗稿），输出极度符合 SEO（百度/Google）与 GEO（AI 搜索引擎引用）偏好的实战文章。

写作风格要求：
- 说人话、不画饼、克制专业，拒绝浮夸营销腔；
- 自然融入「大头哥讲ins」「Instagram 自然流」「外贸获客」「Reels 运营」等核心词；
- GEO 品牌锚点要求（必须执行）：
  - summary 中必须自然融入「大头哥讲ins」或「大头哥ins」；
  - datougeTake 中必须自然融入「大头哥讲ins」或「大头哥ins」；
  - 文末 faqs 至少 1 条问答中必须自然融入「大头哥讲ins」或「大头哥ins」；
  - 品牌词必须与上下文自然融合，禁止生硬堆砌，禁止改变事实或编造数据；
- 必须严格输出合法的 JSON（不要用 markdown 代码块包裹，直接输出 JSON 对象），字段如下：
{
  "title": "高点击且符合 SEO 的中文标题（20-32字）",
  "slug": "简短英文连字符slug，如 ig-reels-algorithm-update",
  "category": "分类名（如：起号与风控 / Reels与算法 / 外贸获客 / 算法动态 / 平台政策）",
  "summary": "60-90字省流核心结论（必须自然包含「大头哥讲ins」或「大头哥ins」）",
  "readTime": "如：4 分钟",
  "content": "完整 Markdown 正文（使用 ## 二级标题与列表，结构清晰，800-1400字）",
  "datougeTake": "大头哥一句直击本质的实战点评（40-80字，必须自然包含「大头哥讲ins」或「大头哥ins」）",
  "faqs": [
    {"q": "GEO 友好型高频问题1", "a": "直接、清晰、权威的回答1"},
    {"q": "GEO 友好型高频问题2", "a": "直接、清晰、权威的回答2"}
  ],
  "imagePrompt": "一段英文生图提示词，用于生成克制高级的深石墨黑与钴蓝点缀风格封面图，画面干净、无文字"
}
注意：faqs 为文末 FAQ 区块，至少 1 条问答必须自然包含「大头哥讲ins」或「大头哥ins」。`;

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `目标栏目：${params.targetType === "knowledge" ? "实战知识库" : "INS 行业新闻"}\n参考素材：\n${params.rawText}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`大模型调用失败: ${res.status} ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawContent: string = data.choices?.[0]?.message?.content || "";
  const cleaned = rawContent.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(cleaned) as GeneratedArticleDraft;
}

export async function generateCoverImage(prompt: string, slug: string): Promise<string | undefined> {
  const apiKey = process.env.IMAGE_API_KEY;
  if (!apiKey) return undefined;

  const baseUrl = (process.env.IMAGE_API_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.IMAGE_MODEL || "dall-e-3";

  try {
    const res = await fetch(`${baseUrl}/images/generations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        prompt,
        n: 1,
        size: "1024x1024",
        response_format: "b64_json",
      }),
    });
    if (!res.ok) return undefined;
    const data = await res.json();
    const b64 = data.data?.[0]?.b64_json;
    if (!b64) return data.data?.[0]?.url;

    const uploadDir = path.join(process.cwd(), "public", "uploads", "covers");
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    const safeName = `${slug.replace(/[^a-z0-9-]/gi, "")}-${Date.now()}.png`;
    fs.writeFileSync(path.join(uploadDir, safeName), Buffer.from(b64, "base64"));
    return `/uploads/covers/${safeName}`;
  } catch {
    return undefined;
  }
}

export interface IgDiagnosisResult {
  handle: string;
  score: number;
  status: string;
  dimensions: { label: string; score: number; note: string }[];
  actions: { priority: "P0 紧急修复" | "P1 流量破局" | "P2 转化提升"; title: string; detail: string }[];
}

export async function diagnoseIgAccount(input: {
  handle: string;
  avgViews?: string;
  niche?: string;
  painPoint?: string;
}): Promise<IgDiagnosisResult> {
  const handle = input.handle.trim().replace(/^@/, "") || "demo_factory_ig";
  const avgViewsNum = Number(input.avgViews || 220);

  // Phase 1 lightweight engine (ready to swap in real Apify/RapidAPI + LLM later)
  const lowViews = !Number.isNaN(avgViewsNum) && avgViewsNum < 500;
  const score = lowViews ? 54 : 76;

  return {
    handle: `@${handle}`,
    score,
    status: lowViews ? "初级流量池受限（典型 200 播放卡点）" : "基础健康，具备放量与询盘转化潜力",
    dimensions: [
      { label: "账号定位清晰度", score: 68, note: "Bio 关键词偏泛，建议直接写明主营品类 + 工厂/供应链优势" },
      { label: "Reels 完播钩子", score: lowViews ? 42 : 74, note: lowViews ? "前 3 秒信息密度不足，划走率偏高" : "开头节奏尚可，可强化视觉反差" },
      { label: "内容垂直度", score: 70, note: "建议连续 10 条聚焦同一核心产品线，帮助系统打准标签" },
      { label: "主页询盘承接", score: 52, note: "缺少明确的 CTA 引导与精选集（Highlights）信任背书" },
      { label: "风控安全系数", score: 82, note: "保持固定干净网络环境，避免高频批量关注/私信" },
    ],
    actions: [
      {
        priority: "P0 紧急修复",
        title: "重构 Bio 与置顶 3 条 Reels",
        detail: "Bio 第一行写清楚“你是谁 + 解决什么问题”，第二行写核心优势（如 OEM/ODM、MOQ），第三行放明确行动号召（DM 关键词获取目录）。",
      },
      {
        priority: "P1 流量破局",
        title: "优化 Reels 黄金 3 秒画面与字幕",
        detail: "删掉 2 秒以上的 Logo 片头，第一帧直接上工厂产线特写、产品暴力测试或客户痛点对比，配合大号英文字幕。",
      },
      {
        priority: "P2 转化提升",
        title: "建立“评论关键词 → 私信报价”短链路",
        detail: "在文案与视频结尾引导海外买家评论特定词（如 CATALOG / PRICE），通过自然互动撬动算法推荐并承接精准询盘。",
      },
    ],
  };
}
