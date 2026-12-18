const APIFY_API_BASE_URL = "https://api.apify.com/v2";
const APIFY_INSTAGRAM_ACTOR = "apify~instagram-scraper";
const MAX_POSTS = 12;
const MAX_REELS = 12;
const APIFY_TIMEOUT_MS = 120000;

export class InstagramDataError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "InstagramDataError";
    this.status = status;
  }
}

export interface InstagramPostSnapshot {
  type?: string;
  ownerUsername?: string;
  caption?: string;
  likes?: number | null;
  comments?: number | null;
  views?: number | null;
  timestamp?: string;
}

export interface InstagramProfileSnapshot {
  username: string;
  fullName?: string;
  biography?: string;
  followersCount?: number | null;
  followsCount?: number | null;
  postsCount?: number | null;
  businessCategoryName?: string | null;
  isBusinessAccount?: boolean | null;
  verified?: boolean | null;
  private?: boolean | null;
  cityName: string | null;
  addressStreet: string | null;
  totalClips: number | null;
  latestPosts: InstagramPostSnapshot[];
  latestReels: InstagramPostSnapshot[];
  fetchedAt: string;
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function toStringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function postViews(post: Record<string, unknown>) {
  return (
    toFiniteNumber(post.videoPlayCount) ??
    toFiniteNumber(post.videoViewCount) ??
    toFiniteNumber(post.viewCount) ??
    toFiniteNumber(post.playsCount)
  );
}

function normalizePost(raw: Record<string, unknown>): InstagramPostSnapshot {
  return {
    type: toStringValue(raw.type),
    ownerUsername: toStringValue(raw.ownerUsername),
    caption: toStringValue(raw.caption)?.slice(0, 800),
    likes: toFiniteNumber(raw.likesCount),
    comments: toFiniteNumber(raw.commentsCount),
    views: postViews(raw),
    timestamp: toStringValue(raw.timestamp),
  };
}

function getDatasetItems(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    const data = (payload as { data?: unknown }).data;
    if (data && typeof data === "object") {
      const items = (data as { items?: unknown }).items;
      if (Array.isArray(items)) return items;
    }
  }
  return [];
}

export async function fetchInstagramProfile(
  handle: string
): Promise<InstagramProfileSnapshot> {
  const token = process.env.APIFY_TOKEN?.trim();
  if (!token) {
    throw new InstagramDataError(
      "Instagram 数据抓取服务未配置（APIFY_TOKEN），请先开通并配置第三方抓取服务。",
      503
    );
  }

  const baseUrl = (process.env.APIFY_API_BASE_URL || APIFY_API_BASE_URL).replace(
    /\/$/,
    ""
  );
  const actor = (process.env.APIFY_INSTAGRAM_ACTOR || APIFY_INSTAGRAM_ACTOR)
    .replace("/", "~")
    .trim();
  const url = `${baseUrl}/acts/${actor}/run-sync-get-dataset-items`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        directUrls: [`https://www.instagram.com/${encodeURIComponent(handle)}/`],
        resultsType: "details",
        resultsLimit: 1,
        addProfileStatistics: true,
      }),
      signal: AbortSignal.timeout(APIFY_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error: unknown) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new InstagramDataError(
      timedOut
        ? "第三方数据抓取超时，请稍后重试。"
        : "第三方数据抓取网络异常，请稍后重试。",
      timedOut ? 504 : 502
    );
  }

  if (!res.ok) {
    throw new InstagramDataError(
      `第三方数据抓取失败（HTTP ${res.status}）。请检查 APIFY_TOKEN、账户额度或稍后重试。`,
      res.status === 401 || res.status === 403 ? 503 : 502
    );
  }

  let payload: unknown;
  try {
    payload = await res.json();
  } catch {
    throw new InstagramDataError("第三方数据抓取返回了无法解析的内容。", 502);
  }

  const items = getDatasetItems(payload);
  if (items.length === 0) {
    throw new InstagramDataError(
      "没有找到该账号的公开资料（可能账号不存在、为私密账号或数据源暂未返回结果）。",
      404
    );
  }

  const records = items.filter(
    (item): item is Record<string, unknown> =>
      Boolean(item) && typeof item === "object"
  );
  const normalizedHandle = handle.toLowerCase();
  const record =
    records.find(
      (item) =>
        String(item.username ?? "").toLowerCase() === normalizedHandle ||
        String(item.ownerUsername ?? "").toLowerCase() === normalizedHandle
    ) ?? records[0];
  if (!record) {
    throw new InstagramDataError("没有找到该账号的公开资料。", 404);
  }
  if (record.error) {
    throw new InstagramDataError(
      `该账号资料暂不可用（${String(record.error)}）。`,
      404
    );
  }

  const rawPosts = Array.isArray(record.latestPosts)
    ? record.latestPosts
    : Array.isArray(record.posts)
    ? record.posts
    : [];
  const latestPosts = rawPosts
    .filter(
      (post): post is Record<string, unknown> =>
        Boolean(post) && typeof post === "object"
    )
    .slice(0, MAX_POSTS)
    .map(normalizePost);
  const rawStatistics =
    record.statistics &&
    typeof record.statistics === "object" &&
    !Array.isArray(record.statistics)
      ? (record.statistics as Record<string, unknown>)
      : null;

  return {
    username: toStringValue(record.username) ?? handle,
    fullName: toStringValue(record.fullName),
    biography: toStringValue(record.biography),
    followersCount: toFiniteNumber(record.followersCount),
    followsCount: toFiniteNumber(record.followsCount),
    postsCount: toFiniteNumber(record.postsCount),
    businessCategoryName: toStringValue(record.businessCategoryName) ?? null,
    isBusinessAccount:
      typeof record.isBusinessAccount === "boolean"
        ? record.isBusinessAccount
        : null,
    verified: typeof record.verified === "boolean" ? record.verified : null,
    private: typeof record.private === "boolean" ? record.private : null,
    cityName:
      toStringValue(rawStatistics?.city_name) ??
      toStringValue(record.city) ??
      null,
    addressStreet:
      toStringValue(rawStatistics?.address_street) ??
      toStringValue(record.addressStreet) ??
      null,
    totalClips: toFiniteNumber(rawStatistics?.total_clips_count),
    latestPosts,
    latestReels: [],
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchInstagramReels(
  handle: string
): Promise<InstagramPostSnapshot[]> {
  const token = process.env.APIFY_TOKEN?.trim();
  if (!token) {
    throw new InstagramDataError(
      "Instagram 数据抓取服务未配置（APIFY_TOKEN），请先开通并配置第三方抓取服务。",
      503
    );
  }

  const baseUrl = (process.env.APIFY_API_BASE_URL || APIFY_API_BASE_URL).replace(
    /\/$/,
    ""
  );
  const actor = (process.env.APIFY_INSTAGRAM_ACTOR || APIFY_INSTAGRAM_ACTOR)
    .replace("/", "~")
    .trim();
  const url = `${baseUrl}/acts/${actor}/run-sync-get-dataset-items`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        directUrls: [`https://www.instagram.com/${encodeURIComponent(handle)}/`],
        resultsType: "reels",
        resultsLimit: MAX_REELS,
      }),
      signal: AbortSignal.timeout(APIFY_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error: unknown) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new InstagramDataError(
      timedOut
        ? "近期 Reels 抓取超时，请稍后重试。"
        : "近期 Reels 抓取网络异常，请稍后重试。",
      timedOut ? 504 : 502
    );
  }

  if (!res.ok) {
    throw new InstagramDataError(
      `近期 Reels 抓取失败（HTTP ${res.status}）。请检查 APIFY_TOKEN、账户额度或稍后重试。`,
      res.status === 401 || res.status === 403 ? 503 : 502
    );
  }

  let payload: unknown;
  try {
    payload = await res.json();
  } catch {
    throw new InstagramDataError("近期 Reels 返回了无法解析的内容。", 502);
  }

  return getDatasetItems(payload)
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object"
    )
    .filter((item) => !item.error)
    .slice(0, MAX_REELS)
    .map(normalizePost);
}
