export const CUSTOM_COVER_STYLE_ID = "custom" as const;
export const DEFAULT_COVER_STYLE_ID = "light-ig-illustration" as const;
export const MAX_COVER_HEADLINE_CHARS = 16;

export const COVER_STYLE_PRESETS = [
  {
    id: "obsidian-cobalt",
    label: "深色钴蓝",
    size: "1024x1024",
    allowHeadline: false,
    allowBrandIcon: false,
    allowPeople: false,
    prompt:
      "obsidian-black background, restrained cobalt-blue accents, architectural studio lighting, clean minimalist composition, subtle professional social-media analytics motifs",
  },
  {
    id: "editorial-paper",
    label: "极简白底编辑风",
    size: "1024x1024",
    allowHeadline: false,
    allowBrandIcon: false,
    allowPeople: false,
    prompt:
      "clean off-white editorial background, warm grey and deep navy accents, premium business magazine art direction, soft natural studio light, generous negative space, subtle abstract editorial objects and paper textures",
  },
  {
    id: "factory-real",
    label: "工厂实拍质感",
    size: "1024x1024",
    allowHeadline: false,
    allowBrandIcon: false,
    allowPeople: false,
    prompt:
      "cinematic industrial manufacturing photography, warm tungsten and steel tones, factory floor depth, precision machinery, quality inspection and material close-ups, realistic high-end commercial photography",
  },
  {
    id: "tech-3d",
    label: "3D 科技抽象",
    size: "1024x1024",
    allowHeadline: false,
    allowBrandIcon: false,
    allowPeople: false,
    prompt:
      "3D abstract geometric forms, glass and brushed metal, deep cobalt and cyan glow, fine data-grid motifs, high-end technology visualization, dramatic dark studio lighting, featuring Instagram-native content motifs such as a floating vertical Reels frame, profile grid tiles, story rings, engagement notification bubbles, and a phone or camera silhouette",
  },
  {
    id: "warm-lifestyle",
    label: "暖色生活方式",
    size: "1024x1024",
    allowHeadline: false,
    allowBrandIcon: false,
    allowPeople: false,
    prompt:
      "warm natural lifestyle editorial photography, sunlit textures, soft neutral tones, tactile materials, aspirational but realistic social-media brand campaign",
  },
  {
    id: "flat-illustration",
    label: "扁平插画",
    size: "1024x1024",
    allowHeadline: false,
    allowBrandIcon: false,
    allowPeople: false,
    prompt:
      "modern flat vector editorial illustration, bold but restrained colors, geometric shapes, clean minimal lines, magazine poster composition, featuring Instagram-native content creation motifs: a vertical Reels video frame, profile grid, story rings, engagement bubble icons, camera and phone silhouettes, and a creator desk",
  },
  {
    id: "light-ig-illustration",
    label: "浅色 INS 插画（参考风·16:9）",
    size: "1344x768",
    allowHeadline: true,
    allowBrandIcon: true,
    allowPeople: true,
    prompt:
      "clean light cool-grey studio background with a very subtle paper grid, premium editorial cover, soft 3D character illustration blended with flat vector UI, a modern smartphone standing on the right showing an Instagram-style profile and vertical Reels feed, small stylized creator figures, floating follower cards, purple-pink-orange gradient camera icons, heart/comment/share notification bubbles, story rings, clean modern B2B social-media growth art direction, generous negative space on the left for a headline",
  },
] as const;

export type CoverStyleId =
  | (typeof COVER_STYLE_PRESETS)[number]["id"]
  | typeof CUSTOM_COVER_STYLE_ID;

export function isCoverStyleId(value: unknown): value is CoverStyleId {
  return (
    typeof value === "string" &&
    (value === CUSTOM_COVER_STYLE_ID ||
      COVER_STYLE_PRESETS.some((preset) => preset.id === value))
  );
}

export function getCoverStylePreset(styleId: CoverStyleId) {
  return COVER_STYLE_PRESETS.find((preset) => preset.id === styleId);
}

export function getCoverStyleSize(styleId: CoverStyleId) {
  return getCoverStylePreset(styleId)?.size ?? "1024x1024";
}

export function getCoverAspect(styleId: CoverStyleId): "1:1" | "16:9" {
  const [width, height] = getCoverStyleSize(styleId).split("x").map(Number);
  return width > height ? "16:9" : "1:1";
}

export function sanitizeCoverHeadline(raw: string) {
  const firstLine = raw
    .replace(/```[a-zA-Z]*\s*/g, "")
    .replace(/```/g, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  if (!firstLine) return "";

  return firstLine
    .replace(/^(?:封面)?关键词[：:]\s*/, "")
    .replace(/^[-*#>\s]+/, "")
    .replace(/^[*_`"“”'‘’\s]+|[*_`"“”'‘’\s]+$/g, "")
    .replace(/[（(]\s*\d+\s*字[）)]\s*$/g, "")
    .replace(/[？?！!。，,；;：:]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanHeadlineCandidate(raw: string) {
  return raw
    .replace(/\b(?:Instagram|Ins|IG)\b/gi, " ")
    .replace(/^(?:外贸(?:工厂|卖家|人|做|团队)?|大头哥(?:讲ins)?|Meta\s*官方)\s*/i, "")
    .replace(/^强调\s*/, "")
    .replace(/["“”'‘’]/g, "")
    .replace(/[？?！!。，,；;：:]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/(?:长期|一直|总是)?(?:卡在|停在)\s*/g, "")
    .replace(/(?:怎么写|如何写|怎么做|如何做|怎么|如何|为什么|为何|是什么|有哪些|怎么办)$/, "")
    .replace(
      /\s*(?:2025|2026|2027)年?\s*(?:最新)?\s*(?:排查|修复)?\s*(?:指南|攻略|教程|手册|全攻略)$/,
      ""
    )
    .replace(/\s*(?:最新|完整|终极)?\s*(?:排查|修复)?\s*(?:指南|攻略|教程|手册|全攻略)$/, "")
    .replace(/(?:逐步|逐渐)?常态化$/, "")
    .replace(/(?:走进|进入).*选题流程$/, "")
    .replace(/^[的与和及\s]+|[的与和及\s]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function fallbackCoverHeadline(title: string) {
  let value = title
    .replace(/[“”"'‘’]/g, "")
    .replace(/（[^）]*）|\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const questionIndex = value.search(/[？?]/);
  if (questionIndex >= 0) {
    value = value.slice(0, questionIndex).trim();
  } else if (/[：:]/.test(value)) {
    const colonParts = value
      .split(/[：:]/)
      .map((part) => cleanHeadlineCandidate(part))
      .filter(Boolean);
    const [beforeColon, afterColon] = colonParts;
    if (
      beforeColon &&
      afterColon &&
      /必看|指南|教程|攻略|干货|拆解|复盘|教你|带你/.test(beforeColon) &&
      Array.from(afterColon).length <= MAX_COVER_HEADLINE_CHARS
    ) {
      value = afterColon;
    } else {
      value =
        [...colonParts].sort(
          (a, b) => Array.from(a).length - Array.from(b).length
        )[0] ?? value;
    }
  }

  const headline = cleanHeadlineCandidate(value).replace(/[，,].*$/, "").trim();
  return Array.from(headline).slice(0, MAX_COVER_HEADLINE_CHARS).join("").trim();
}

export function buildCoverPrompt(input: {
  title: string;
  summary: string;
  category: string;
  styleId: CoverStyleId;
  customStyle?: string;
  headline?: string;
}) {
  const title = input.title.replace(/\s+/g, " ").slice(0, 120);
  const providedHeadline = sanitizeCoverHeadline(input.headline ?? "");
  const headline =
    providedHeadline &&
    Array.from(providedHeadline).length <= MAX_COVER_HEADLINE_CHARS
      ? providedHeadline
      : fallbackCoverHeadline(input.title);
  const summary = input.summary.replace(/\s+/g, " ").slice(0, 220);
  const preset = getCoverStylePreset(input.styleId);
  const customStyle =
    typeof input.customStyle === "string"
      ? input.customStyle.replace(/\s+/g, " ").trim().slice(0, 400)
      : "";
  const artDirection =
    (preset ? preset.prompt : customStyle) || COVER_STYLE_PRESETS[0].prompt;
  const size = preset?.size ?? "1024x1024";
  const [width, height] = size.split("x").map(Number);
  const isWide = width > height;
  const allowHeadline = preset?.allowHeadline === true;
  const allowBrandIcon = preset?.allowBrandIcon === true;
  const allowPeople = preset?.allowPeople === true;

  const prompt = [
    "Create a premium editorial cover image for a Chinese B2B Instagram growth article.",
    `Topic: ${title}.`,
    `Context: ${summary}.`,
    `Category: ${input.category}.`,
    `Art direction: ${artDirection}.`,
    `Composition: ${
      isWide
        ? "wide 16:9 horizontal editorial cover with a balanced editorial layout"
        : "square 1:1 composition"
    }.`,
    "Platform context: this is an Instagram growth publication. The image must include at least one clearly recognizable Instagram-related visual cue integrated into the scene, such as a vertical Reels or Stories frame, profile grid, story ring, engagement notification bubbles, camera/phone silhouette, or creator analytics desk.",
  ];

  if (allowBrandIcon) {
    prompt.push(
      "Brand iconography: use purple-pink-orange gradient rounded-square camera icons reminiscent of Instagram, plus familiar social UI icons. Do not render the Instagram wordmark or any other brand name."
    );
  } else {
    prompt.push("Do not reproduce the official Instagram logo, wordmark, or any other brand mark.");
  }

  if (allowHeadline) {
    prompt.push(
      `Headline text: render exactly this short Chinese keyword phrase in large bold dark-navy sans-serif type on the left side: "${headline}". Use one line if it fits, and never more than two lines. Keep the typography refined and airy, with generous line spacing and ample negative space around it.`
    );
    prompt.push(
      "Only this short headline is allowed. Do not render the full article title, subtitles, years, step counts, labels, UI copy, URLs, or watermarks. Keep every other surface text-free and do not crowd the illustration with the headline."
    );
  } else {
    prompt.push(
      "Visual rules: no text, no words, no lettering, no logos, no watermarks, high-end and original."
    );
  }

  if (allowPeople) {
    prompt.push(
      "Include small stylized human creator figures interacting with the smartphone and social content."
    );
  } else {
    prompt.push("No people unless the article topic requires a human subject.");
  }

  return prompt.join(" ");
}
