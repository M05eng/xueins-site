export const CUSTOM_COVER_STYLE_ID = "custom" as const;
export const DEFAULT_COVER_STYLE_ID = "obsidian-cobalt" as const;

export const COVER_STYLE_PRESETS = [
  {
    id: "obsidian-cobalt",
    label: "深色钴蓝（当前）",
    prompt:
      "obsidian-black background, restrained cobalt-blue accents, architectural studio lighting, clean minimalist composition, subtle professional social-media analytics motifs",
  },
  {
    id: "editorial-paper",
    label: "极简白底编辑风",
    prompt:
      "clean off-white editorial background, warm grey and deep navy accents, premium business magazine art direction, soft natural studio light, generous negative space, subtle abstract editorial objects and paper textures",
  },
  {
    id: "factory-real",
    label: "工厂实拍质感",
    prompt:
      "cinematic industrial manufacturing photography, warm tungsten and steel tones, factory floor depth, precision machinery, quality inspection and material close-ups, realistic high-end commercial photography",
  },
  {
    id: "tech-3d",
    label: "3D 科技抽象",
    prompt:
      "3D abstract geometric forms, glass and brushed metal, deep cobalt and cyan glow, fine data-grid motifs, high-end technology visualization, dramatic dark studio lighting, featuring Instagram-native content motifs such as a floating vertical Reels frame, profile grid tiles, story rings, engagement notification bubbles, and a phone or camera silhouette",
  },
  {
    id: "warm-lifestyle",
    label: "暖色生活方式",
    prompt:
      "warm natural lifestyle editorial photography, sunlit textures, soft neutral tones, tactile materials, aspirational but realistic social-media brand campaign",
  },
  {
    id: "flat-illustration",
    label: "扁平插画",
    prompt:
      "modern flat vector editorial illustration, bold but restrained colors, geometric shapes, clean minimal lines, magazine poster composition, featuring Instagram-native content creation motifs: a vertical Reels video frame, profile grid, story rings, engagement bubble icons, camera and phone silhouettes, and a creator desk",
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

export function buildCoverPrompt(input: {
  title: string;
  summary: string;
  category: string;
  styleId: CoverStyleId;
  customStyle?: string;
}) {
  const title = input.title.replace(/\s+/g, " ").slice(0, 120);
  const summary = input.summary.replace(/\s+/g, " ").slice(0, 220);
  const preset = COVER_STYLE_PRESETS.find(
    (item) => item.id === input.styleId
  );
  const customStyle =
    typeof input.customStyle === "string"
      ? input.customStyle.replace(/\s+/g, " ").trim().slice(0, 400)
      : "";
  const artDirection = (preset ? preset.prompt : customStyle) || COVER_STYLE_PRESETS[0].prompt;

  return [
    "Create a premium editorial cover image for a Chinese B2B Instagram growth article.",
    `Topic: ${title}.`,
    `Context: ${summary}.`,
    `Category: ${input.category}.`,
    `Art direction: ${artDirection}.`,
    "Platform context: this is an Instagram growth publication. The image must include at least one clearly recognizable Instagram-related visual cue integrated into the scene, such as a vertical Reels or Stories frame, profile grid, story ring, engagement notification bubbles, camera/phone silhouette, or creator analytics desk. Do not reproduce the official Instagram logo or wordmark.",
    "Visual rules: no text, no words, no lettering, no logos, no watermarks, square 1:1 composition, high-end and original, no people unless the article topic requires a human subject.",
  ].join(" ");
}
