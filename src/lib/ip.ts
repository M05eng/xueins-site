export interface IpAssessmentResult {
  target: string;
  score: number;
  grade: "优质可用" | "谨慎观察" | "高危慎用";
  sourcesUsed: string[];
  optionalSourcesMissing: string[];
  grid: {
    networkType: string;
    asnOrg: string;
    locationTz: string;
    nativeStatus: string;
    riskHit: string;
    proxyFeature: string;
  };
  recommendations: string[];
  disclaimer: string;
}

const IPQC_API_BASE = "https://ipqc.cc";
const IPQC_HEADERS = {
  Accept: "application/json",
  "User-Agent": "xueins-ipqc-integration/1.0 (+https://xueins.com)",
};
const IPQC_TIMEOUT_MS = 7000;

interface IpqcAsn {
  asn?: number | null;
  org?: string | null;
  country?: string | null;
  category?: string | null;
}

interface IpqcGeoPrimary {
  countryCode?: string | null;
  countryName?: string | null;
  region?: string | null;
  city?: string | null;
  timezone?: string | null;
}

interface IpqcGeo {
  primary?: IpqcGeoPrimary | null;
}

interface IpqcNativeCheck {
  status?: string | null;
  label?: string | null;
  registeredCountry?: string | null;
  locatedCountry?: string | null;
  note?: string | null;
}

interface IpqcScore {
  value?: number | null;
  riskScore?: number | null;
  insufficientEvidence?: boolean | null;
}

interface IpqcFlags {
  isTor?: boolean | null;
  isVpn?: boolean | null;
  isProxy?: boolean | null;
  isDatacenter?: boolean | null;
  isMobile?: boolean | null;
  isAbuser?: boolean | null;
  isBot?: boolean | null;
  isRelay?: boolean | null;
  isBogon?: boolean | null;
  isWarp?: boolean | null;
  isResidentialProxy?: boolean | null;
  isBotProxy?: boolean | null;
  isTorExit?: boolean | null;
  inBitwire?: boolean | null;
  inBitwireInbound?: boolean | null;
  inSpamhausDrop?: boolean | null;
  inAsnDrop?: boolean | null;
  ipsumHits?: number | null;
  effectiveDnsblHits?: string[] | null;
  blacklistHitCount?: number | null;
  cloudProvider?: string | null;
}

interface IpqcPurityData {
  ok?: boolean;
  ip?: string;
  isPrivate?: boolean;
  ipType?: string;
  ipTypeLabel?: string;
  score?: IpqcScore | null;
  asn?: IpqcAsn | null;
  geo?: IpqcGeo | null;
  nativeCheck?: IpqcNativeCheck | null;
  flags?: IpqcFlags | null;
}

interface IpqcResidentialData {
  ok?: boolean;
  ip?: string;
  isPrivate?: boolean;
  ipType?: string;
  ipTypeLabel?: string;
  asn?: IpqcAsn | null;
  verdict?: string;
  flags?: IpqcFlags | null;
}

interface IpqcBlacklistZone {
  zoneId?: string;
  name?: string;
  category?: string;
  status?: string;
  meaning?: string;
}

interface IpqcBlacklistStats {
  applicable?: number;
  succeeded?: number;
  listed?: number;
  failed?: number;
}

interface IpqcOfflineLists {
  ipsumHits?: number;
  inBitwire?: boolean;
  inBitwireInbound?: boolean;
  inSpamhausDrop?: boolean;
  inAsnDrop?: boolean;
  isTorExit?: boolean;
  isBotProxy?: boolean;
}

interface IpqcBlacklistData {
  ok?: boolean;
  stats?: IpqcBlacklistStats | null;
  zones?: IpqcBlacklistZone[] | null;
  grouped?: Record<string, IpqcBlacklistZone[] | undefined> | null;
  offlineLists?: IpqcOfflineLists | null;
  blacklistHitCount?: number | null;
}

interface ProxyCheckInfo {
  country?: string;
  city?: string;
  timezone?: string;
  proxy?: string;
  type?: string;
  risk?: number;
  asn?: string;
  provider?: string;
}

interface ProxyCheckResponse {
  status?: string;
  message?: string;
  [key: string]: unknown;
}

interface AbuseData {
  abuseConfidenceScore?: number;
  usageType?: string;
  isp?: string;
  countryCode?: string;
  city?: string;
}

interface AbuseResponse {
  data?: AbuseData;
}

interface IpqsData {
  success?: boolean;
  fraud_score?: number;
  proxy?: boolean;
  vpn?: boolean;
  tor?: boolean;
  active_vpn?: boolean;
  active_tor?: boolean;
  recent_abuse?: boolean;
  bot_status?: boolean;
  is_residential_proxy?: boolean;
  mobile?: boolean;
  country_code?: string;
  city?: string;
  timezone?: string;
  ISP?: string;
  ASN?: string | number;
}

interface IpinfoData {
  ip?: string;
  country?: string;
  city?: string;
  timezone?: string;
  org?: string;
  bogon?: boolean;
}

interface IpApiData {
  status?: string;
  country?: string;
  city?: string;
  timezone?: string;
  isp?: string;
  org?: string;
  as?: string;
  proxy?: boolean;
  hosting?: boolean;
  mobile?: boolean;
}

type GeoLookup =
  | { provider: "ipinfo"; data: IpinfoData }
  | { provider: "ip-api"; data: IpApiData };

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asnNumber(value: unknown) {
  const text = String(value ?? "").trim();
  if (/^AS\d+$/i.test(text)) return text.toUpperCase();
  if (/^\d+$/.test(text)) return `AS${text}`;
  return "";
}

function formatIpqcAsn(asn?: IpqcAsn | null) {
  if (!asn) return "";
  return [asnNumber(asn.asn), asn.org?.trim()].filter(Boolean).join(" ");
}

async function fetchJsonWithTimeout<T>(
  url: string,
  init?: RequestInit,
  timeoutMs = 4500
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function assessIpEnvironment(rawIp: string): Promise<IpAssessmentResult> {
  const ip = rawIp.trim();
  const proxyCheckKey = process.env.PROXYCHECK_KEY || "";
  const abuseKey = process.env.ABUSEIPDB_KEY || "";
  const ipqsKey = process.env.IPQS_KEY || "";
  const ipinfoToken = process.env.IPINFO_TOKEN || "";
  const optionalSourcesMissing = [
    !abuseKey.trim() ? "AbuseIPDB" : "",
    !ipqsKey.trim() ? "IPQualityScore" : "",
    !ipinfoToken.trim() ? "IPinfo" : "",
  ].filter(Boolean);

  const query = encodeURIComponent(ip);
  const geoLookupPromise: Promise<GeoLookup | null> = ipinfoToken
    ? fetchJsonWithTimeout<IpinfoData>(
        `https://ipinfo.io/${query}?token=${encodeURIComponent(ipinfoToken)}`
      ).then((data) => (data?.ip ? { provider: "ipinfo" as const, data } : null))
    : fetchJsonWithTimeout<IpApiData>(
        `http://ip-api.com/json/${query}?fields=status,country,city,timezone,isp,org,as,proxy,hosting,mobile`
      ).then((data) => (data?.status === "success" ? { provider: "ip-api" as const, data } : null));

  const abusePromise: Promise<AbuseResponse | null> = abuseKey
    ? fetchJsonWithTimeout<AbuseResponse>(
        `https://api.abuseipdb.com/api/v2/check?ipAddress=${query}&maxAgeInDays=90`,
        { headers: { Key: abuseKey, Accept: "application/json" } }
      )
    : Promise.resolve(null);

  const ipqsPromise: Promise<IpqsData | null> = ipqsKey
    ? fetchJsonWithTimeout<IpqsData>(
        `https://ipqualityscore.com/api/json/ip/${encodeURIComponent(ipqsKey)}/${query}?strictness=1&fast=true`
      )
    : Promise.resolve(null);

  const ipqcInit: RequestInit = { headers: IPQC_HEADERS };

  // IPQC 的三个结果与独立风控源并行请求，单个源失败不会阻塞整次评估。
  const [
    proxyCheckData,
    abuseData,
    ipqsData,
    geoLookup,
    ipqcPurityData,
    ipqcResidentialData,
    ipqcBlacklistData,
  ] = await Promise.all([
    fetchJsonWithTimeout<ProxyCheckResponse>(
      `https://proxycheck.io/v2/${query}?vpn=1&asn=1&risk=1${
        proxyCheckKey ? `&key=${encodeURIComponent(proxyCheckKey)}` : ""
      }`
    ),
    abusePromise,
    ipqsPromise,
    geoLookupPromise,
    fetchJsonWithTimeout<IpqcPurityData>(
      `${IPQC_API_BASE}/api/tools/v1/purity?ip=${query}`,
      ipqcInit,
      IPQC_TIMEOUT_MS
    ),
    fetchJsonWithTimeout<IpqcResidentialData>(
      `${IPQC_API_BASE}/api/tools/v1/residential?ip=${query}`,
      ipqcInit,
      IPQC_TIMEOUT_MS
    ),
    fetchJsonWithTimeout<IpqcBlacklistData>(
      `${IPQC_API_BASE}/api/tools/v1/blacklist?ip=${query}`,
      ipqcInit,
      IPQC_TIMEOUT_MS
    ),
  ]);

  const purity =
    ipqcPurityData &&
    ipqcPurityData.ok !== false &&
    (ipqcPurityData.ip || ipqcPurityData.ipType || ipqcPurityData.score)
      ? ipqcPurityData
      : null;
  const residential =
    ipqcResidentialData &&
    ipqcResidentialData.ok !== false &&
    (ipqcResidentialData.ip || ipqcResidentialData.verdict || ipqcResidentialData.flags)
      ? ipqcResidentialData
      : null;
  const blacklist =
    ipqcBlacklistData &&
    ipqcBlacklistData.ok !== false &&
    (ipqcBlacklistData.zones ||
      ipqcBlacklistData.grouped ||
      ipqcBlacklistData.offlineLists ||
      typeof ipqcBlacklistData.blacklistHitCount === "number")
      ? ipqcBlacklistData
      : null;

  let country = "";
  let city = "";
  let timezone = "";
  let asnOrg = "";

  let ipTypeKey = "";
  let ipTypeLabel = "";
  let nativeCheck: IpqcNativeCheck | null = null;
  let residentialVerdict = "";

  let isPrivate = false;
  let isHosting = false;
  let isMobile = false;
  let isProxy = false;
  let isVpn = false;
  let isTor = false;
  let isResidentialProxy = false;
  let isRelay = false;
  let isBot = false;
  let isBotProxy = false;
  let isAbuser = false;
  let isBogon = false;
  let isWarp = false;
  let cloudProvider = "";

  let ipqcScore: number | null = null;
  let ipqcRiskScore: number | null = null;
  let ipqcInsufficientEvidence = false;
  let ipqcBlacklistHitCount: number | null = null;
  let ipqcEffectiveDnsblHits: string[] = [];
  let ipqcOfflineIpsumHits = 0;
  let ipqcTorExit = false;
  let ipqcBotProxy = false;
  let ipqcBitwire = false;
  let ipqcBitwireInbound = false;
  let ipqcSpamhausDrop = false;
  let ipqcAsnDrop = false;

  let abuseScore: number | null = null;
  let fraudScore: number | null = null;
  let proxyCheckRisk: number | null = null;
  let ipqsRecentAbuse = false;
  let ipqsBot = false;

  let dnsblApplicable: number | null = null;
  let dnsblSucceeded: number | null = null;
  let dnsblFailed = 0;
  let blacklistHitCount: number | null = null;

  const maliciousHits = new Set<string>();
  const mailPolicyHits = new Set<string>();
  const proxySourceNames = new Set<string>();
  const sourcesUsed: string[] = [];

  const addSource = (name: string) => {
    if (!sourcesUsed.includes(name)) sourcesUsed.push(name);
  };

  const applyIpqcFlags = (flags?: IpqcFlags | null) => {
    if (!flags) return;
    if (flags.isTor) isTor = true;
    if (flags.isVpn) isVpn = true;
    if (flags.isProxy) isProxy = true;
    if (flags.isDatacenter) isHosting = true;
    if (flags.isMobile) isMobile = true;
    if (flags.isAbuser) isAbuser = true;
    if (flags.isBot) isBot = true;
    if (flags.isRelay) isRelay = true;
    if (flags.isBogon) isBogon = true;
    if (flags.isWarp) isWarp = true;
    if (flags.isResidentialProxy) isResidentialProxy = true;
    if (flags.isBotProxy) isBotProxy = true;
    if (flags.isTorExit) ipqcTorExit = true;
    if (flags.inBitwire) ipqcBitwire = true;
    if (flags.inBitwireInbound) ipqcBitwireInbound = true;
    if (flags.inSpamhausDrop) ipqcSpamhausDrop = true;
    if (flags.inAsnDrop) ipqcAsnDrop = true;
    if (typeof flags.ipsumHits === "number") {
      ipqcOfflineIpsumHits = Math.max(ipqcOfflineIpsumHits, flags.ipsumHits);
    }
    if (flags.cloudProvider && !cloudProvider) cloudProvider = flags.cloudProvider.trim();
  };

  // IPQC 纯净度：保留评分、网络类型、原生属性、代理/机房标记与高风险 DNSBL。
  if (purity) {
    addSource("IPQC 纯净度");
    if (purity.isPrivate) isPrivate = true;
    if (purity.ipType) ipTypeKey = purity.ipType;
    if (purity.ipTypeLabel) ipTypeLabel = purity.ipTypeLabel;
    if (!asnOrg) asnOrg = formatIpqcAsn(purity.asn);
    if (!country) {
      country = purity.geo?.primary?.countryName || purity.geo?.primary?.countryCode || "";
    }
    if (!city) city = purity.geo?.primary?.city || "";
    if (!timezone) timezone = purity.geo?.primary?.timezone || "";
    if (purity.nativeCheck) nativeCheck = purity.nativeCheck;
    ipqcScore = toFiniteNumber(purity.score?.value);
    ipqcRiskScore = toFiniteNumber(purity.score?.riskScore);
    ipqcInsufficientEvidence = purity.score?.insufficientEvidence === true;
    ipqcBlacklistHitCount = toFiniteNumber(purity.flags?.blacklistHitCount);
    ipqcEffectiveDnsblHits = Array.isArray(purity.flags?.effectiveDnsblHits)
      ? purity.flags.effectiveDnsblHits.filter((item): item is string => typeof item === "string" && item.trim() !== "")
      : [];
    applyIpqcFlags(purity.flags);
  }

  // IPQC 真住宅四关：只取最终结论与高优先级网络/代理标记，不暴露逐关底层报文字段。
  if (residential) {
    addSource("IPQC 真住宅四关");
    if (residential.isPrivate) isPrivate = true;
    if (!residentialVerdict && residential.verdict) residentialVerdict = residential.verdict.trim();
    if (!ipTypeKey && residential.ipType) ipTypeKey = residential.ipType;
    if (!ipTypeLabel && residential.ipTypeLabel) ipTypeLabel = residential.ipTypeLabel;
    if (!asnOrg) asnOrg = formatIpqcAsn(residential.asn);
    applyIpqcFlags(residential.flags);
  }

  // IPQC 黑名单：仅将攻击、代理滥用、Tor 出口归为恶意命中；邮件策略提示不参与扣分。
  if (blacklist) {
    addSource("IPQC 黑名单");
    dnsblApplicable = toFiniteNumber(blacklist.stats?.applicable);
    dnsblSucceeded = toFiniteNumber(blacklist.stats?.succeeded);
    dnsblFailed = toFiniteNumber(blacklist.stats?.failed) ?? 0;
    blacklistHitCount = toFiniteNumber(blacklist.blacklistHitCount);

    const zoneList: IpqcBlacklistZone[] = [];
    if (Array.isArray(blacklist.zones)) zoneList.push(...blacklist.zones);
    if (blacklist.grouped) {
      for (const list of Object.values(blacklist.grouped)) {
        if (Array.isArray(list)) zoneList.push(...list);
      }
    }
    if (dnsblApplicable === null && zoneList.length > 0) {
      dnsblApplicable = zoneList.length;
    }

    for (const zone of zoneList) {
      if (!zone || zone.status !== "listed") continue;
      const name = (zone.name || zone.zoneId || "未命名 DNSBL").trim();
      const category = zone.category || "";
      if (category === "policy_info") continue;
      if (category === "mail_policy") {
        mailPolicyHits.add(name);
        continue;
      }
      maliciousHits.add(name);
      if (category === "tor_exit" || /tor\s*exit/i.test(name)) ipqcTorExit = true;
    }

    const offline = blacklist.offlineLists;
    if (offline) {
      ipqcOfflineIpsumHits = Math.max(ipqcOfflineIpsumHits, toFiniteNumber(offline.ipsumHits) ?? 0);
      ipqcTorExit = ipqcTorExit || Boolean(offline.isTorExit);
      ipqcBotProxy = ipqcBotProxy || Boolean(offline.isBotProxy);
      ipqcBitwire = ipqcBitwire || Boolean(offline.inBitwire);
      ipqcBitwireInbound = ipqcBitwireInbound || Boolean(offline.inBitwireInbound);
      ipqcSpamhausDrop = ipqcSpamhausDrop || Boolean(offline.inSpamhausDrop);
      ipqcAsnDrop = ipqcAsnDrop || Boolean(offline.inAsnDrop);
    }
  }

  for (const hit of ipqcEffectiveDnsblHits) {
    maliciousHits.add(hit.trim());
    if (/tor\s*exit/i.test(hit)) ipqcTorExit = true;
  }

  // ProxyCheck.io：VPN / 代理 / 风险分。
  const rawProxyCheck = proxyCheckData?.[ip];
  const pc =
    rawProxyCheck && typeof rawProxyCheck === "object" && !Array.isArray(rawProxyCheck)
      ? (rawProxyCheck as ProxyCheckInfo)
      : null;
  let proxyCheckProxySignal = false;
  if (pc) {
    addSource("ProxyCheck.io");
    const type = String(pc.type || "").toLowerCase();
    if (!country && pc.country) country = pc.country;
    if (!city && pc.city) city = pc.city;
    if (!timezone && pc.timezone) timezone = pc.timezone;
    if (!asnOrg) {
      asnOrg = [asnNumber(pc.asn), pc.provider?.trim()].filter(Boolean).join(" ");
    }
    if (pc.proxy === "yes" || /\b(proxy|socks|http proxy)\b/.test(type)) isProxy = true;
    if (/\bvpn\b/.test(type)) isVpn = true;
    if (/\b(hosting|datacenter|data center|cdn|business)\b/.test(type)) isHosting = true;
    proxyCheckRisk = toFiniteNumber(pc.risk);
    proxyCheckProxySignal =
      pc.proxy === "yes" || /\b(proxy|vpn|socks|http proxy)\b/.test(type);
    if (proxyCheckProxySignal) proxySourceNames.add("ProxyCheck.io");
  }

  // AbuseIPDB：历史滥用置信度与网络用途。
  const abuse = abuseData?.data;
  if (abuse) {
    addSource("AbuseIPDB");
    abuseScore = clamp(toFiniteNumber(abuse.abuseConfidenceScore) ?? 0, 0, 100);
    if (abuse.usageType && /data center|web hosting|hosting/i.test(abuse.usageType)) {
      isHosting = true;
    }
    if (!asnOrg && abuse.isp) asnOrg = abuse.isp.trim();
    if (!country && abuse.countryCode) country = abuse.countryCode;
    if (!city && abuse.city) city = abuse.city;
  }

  // IPQualityScore：欺诈分、住宅代理、近期滥用与 VPN/Tor 标记。
  if (ipqsData?.success) {
    addSource("IPQualityScore");
    fraudScore = clamp(toFiniteNumber(ipqsData.fraud_score) ?? 0, 0, 100);
    if (ipqsData.proxy) isProxy = true;
    if (ipqsData.vpn || ipqsData.active_vpn) isVpn = true;
    if (ipqsData.tor || ipqsData.active_tor) isTor = true;
    if (ipqsData.is_residential_proxy) isResidentialProxy = true;
    if (ipqsData.mobile) isMobile = true;
    ipqsRecentAbuse = Boolean(ipqsData.recent_abuse);
    ipqsBot = Boolean(ipqsData.bot_status);
    if (!country && ipqsData.country_code) country = ipqsData.country_code;
    if (!city && ipqsData.city) city = ipqsData.city;
    if (!timezone && ipqsData.timezone) timezone = ipqsData.timezone;
    if (!asnOrg && (ipqsData.ASN || ipqsData.ISP)) {
      asnOrg = [asnNumber(ipqsData.ASN), ipqsData.ISP?.trim()].filter(Boolean).join(" ");
    }
    if (ipqsData.proxy || ipqsData.vpn || ipqsData.tor || ipqsData.active_vpn || ipqsData.active_tor) {
      proxySourceNames.add("IPQualityScore");
    }
  }

  // 地理 / ASN 基线。IPinfo 可用时优先，否则使用免 Key 的 ip-api.com。
  if (geoLookup?.provider === "ipinfo") {
    addSource("IPinfo");
    const data = geoLookup.data;
    if (!country && data.country) country = data.country;
    if (!city && data.city) city = data.city;
    if (!timezone && data.timezone) timezone = data.timezone;
    if (!asnOrg && data.org) asnOrg = data.org.trim();
    if (data.bogon) isBogon = true;
  } else if (geoLookup?.provider === "ip-api") {
    addSource("ip-api.com");
    const data = geoLookup.data;
    if (!country && data.country) country = data.country;
    if (!city && data.city) city = data.city;
    if (!timezone && data.timezone) timezone = data.timezone;
    if (!asnOrg) {
      asnOrg = (data.as || data.org || data.isp || "").trim();
    }
    if (data.hosting) isHosting = true;
    if (data.proxy) {
      isProxy = true;
      proxySourceNames.add("ip-api.com");
    }
    if (data.mobile) isMobile = true;
  }

  if (ipTypeKey === "datacenter" || ipTypeKey === "hosting" || ipTypeKey === "cdn") {
    isHosting = true;
  }
  if (ipTypeKey === "mobile" || ipTypeKey === "cellular") isMobile = true;

  const ipqcProxySignal = Boolean(
    purity?.flags &&
      (purity.flags.isProxy ||
        purity.flags.isVpn ||
        purity.flags.isTor ||
        purity.flags.isResidentialProxy) ||
      residential?.flags &&
        (residential.flags.isProxy ||
          residential.flags.isVpn ||
          residential.flags.isTor ||
          residential.flags.isResidentialProxy) ||
      /^(proxy|vpn|tor)$/i.test(ipTypeKey)
  );
  if (ipqcProxySignal) proxySourceNames.add("IPQC");
  const proxySourceCount = proxySourceNames.size;

  const maliciousHitList = Array.from(maliciousHits).filter(Boolean);
  const mailPolicyHitList = Array.from(mailPolicyHits).filter(Boolean);
  const maliciousHitCount = Math.max(
    maliciousHitList.length,
    ipqcBlacklistHitCount ?? 0,
    blacklistHitCount ?? 0
  );
  const torExit =
    isTor || ipqcTorExit || maliciousHitList.some((name) => /tor\s*exit/i.test(name));
  const offlineEvidence: string[] = [];
  if (ipqcTorExit) offlineEvidence.push("Tor Exit");
  if (ipqcBotProxy) offlineEvidence.push("BotProxy");
  if (ipqcSpamhausDrop || ipqcAsnDrop) offlineEvidence.push("Spamhaus DROP");
  if (ipqcBitwire || ipqcBitwireInbound) offlineEvidence.push("Bitwire");
  if (ipqcOfflineIpsumHits > 0) offlineEvidence.push(`IPsum（${ipqcOfflineIpsumHits} 条）`);

  const hasRiskLibraryData = Boolean(purity || blacklist || pc || abuse || ipqsData?.success);
  const hasAnyLiveData = Boolean(
    purity || residential || blacklist || pc || abuse || ipqsData?.success
  );
  const hasAnySource = sourcesUsed.length > 0;
  if (!hasAnySource) addSource("实时数据源不可用");

  // 综合评分：IPQC 纯净度为主，AbuseIPDB / IPQualityScore / ProxyCheck.io 作为独立交叉校验。
  const scoreParts: Array<{ value: number; weight: number }> = [];
  if (ipqcScore !== null) {
    scoreParts.push({ value: clamp(ipqcScore, 0, 100), weight: 0.5 });
  }
  if (abuseScore !== null) {
    scoreParts.push({ value: clamp(100 - abuseScore, 0, 100), weight: 0.2 });
  }
  if (fraudScore !== null) {
    scoreParts.push({ value: clamp(100 - fraudScore, 0, 100), weight: 0.2 });
  }
  if (proxyCheckRisk !== null) {
    scoreParts.push({ value: clamp(100 - proxyCheckRisk, 0, 100), weight: 0.1 });
  }

  let score = 60;
  const totalWeight = scoreParts.reduce((sum, part) => sum + part.weight, 0);
  if (totalWeight > 0) {
    score = Math.round(
      scoreParts.reduce((sum, part) => sum + part.value * part.weight, 0) / totalWeight
    );
  } else if (hasAnyLiveData) {
    score = 96;
  }

  const hasScoreData = scoreParts.length > 0;

  let cap = 100;
  const applyCap = (value: number) => {
    cap = Math.min(cap, value);
  };

  if (isPrivate || isBogon) applyCap(20);
  if (ipqcInsufficientEvidence) applyCap(70);
  if (!hasScoreData) applyCap(79);

  if (!residentialVerdict || residentialVerdict !== "真住宅") {
    if (residentialVerdict === "不是住宅") {
      applyCap(isMobile ? 68 : isHosting ? 58 : 65);
    } else if (isHosting) {
      applyCap(58);
    } else if (isMobile) {
      applyCap(68);
    } else {
      applyCap(79);
    }
  }

  if (torExit) applyCap(25);
  if (isResidentialProxy) applyCap(35);
  if (isVpn || isProxy) {
    applyCap(proxySourceCount >= 2 ? 45 : 58);
  }
  if (isRelay) applyCap(50);
  if (isBotProxy) applyCap(40);
  if (isBot) applyCap(55);
  if (isAbuser) applyCap(60);
  if (isWarp) applyCap(58);

  if (maliciousHitCount > 0) {
    applyCap(torExit ? 25 : 45);
  }
  if (ipqcTorExit) applyCap(25);
  if (ipqcBotProxy) applyCap(40);
  if (ipqcSpamhausDrop || ipqcAsnDrop) applyCap(40);
  if (ipqcBitwire || ipqcBitwireInbound) applyCap(45);
  if (ipqcOfflineIpsumHits >= 3) applyCap(45);
  else if (ipqcOfflineIpsumHits > 0) applyCap(65);

  let highRiskSourceCount = 0;
  if (ipqcRiskScore !== null && ipqcRiskScore >= 50) highRiskSourceCount += 1;
  if (abuseScore !== null && abuseScore >= 25) {
    highRiskSourceCount += 1;
    applyCap(abuseScore >= 75 ? 35 : abuseScore >= 50 ? 45 : 60);
  }
  if (fraudScore !== null && fraudScore >= 30) {
    if (fraudScore >= 50) highRiskSourceCount += 1;
    applyCap(fraudScore >= 85 ? 30 : fraudScore >= 70 ? 42 : fraudScore >= 50 ? 55 : 70);
  }
  if (proxyCheckRisk !== null && proxyCheckRisk >= 25) {
    if (proxyCheckRisk >= 50) highRiskSourceCount += 1;
    applyCap(
      proxyCheckRisk >= 80 ? 40 : proxyCheckRisk >= 60 ? 50 : proxyCheckRisk >= 40 ? 62 : 72
    );
  }
  if (highRiskSourceCount >= 2) applyCap(45);
  if (ipqsRecentAbuse) applyCap(55);
  if (ipqsBot) applyCap(50);

  // 原生 / 广播属性：只输出结论，不返回原始 RDAP / PTR 字段。
  let nativeMismatch = false;
  let nativeStatus = "";
  const nativeRawStatus = (nativeCheck?.status || "").toLowerCase();
  const nativeLabel = (nativeCheck?.label || "").trim();
  const registeredCountry = nativeCheck?.registeredCountry || "";
  const locatedCountry = nativeCheck?.locatedCountry || "";
  const nativeCountryDiff = Boolean(
    registeredCountry && locatedCountry && registeredCountry !== locatedCountry
  );
  let nativeKind: "native" | "broadcast" | "unknown" = "unknown";
  if (nativeRawStatus) {
    if (nativeRawStatus === "native" || nativeRawStatus === "pass") nativeKind = "native";
    else if (
      nativeRawStatus === "non_native" ||
      nativeRawStatus === "non-native" ||
      nativeRawStatus === "broadcast" ||
      nativeRawStatus === "mismatch" ||
      nativeRawStatus === "fail"
    ) {
      nativeKind = "broadcast";
    } else if (nativeRawStatus !== "unknown" && nativeRawStatus !== "unverified") {
      nativeKind = "broadcast";
    }
    if (nativeKind === "unknown" && /非原生|不是原生|广播/i.test(nativeLabel)) {
      nativeKind = "broadcast";
    }
  } else if (nativeLabel) {
    if (/非原生|不是原生|广播/i.test(nativeLabel)) nativeKind = "broadcast";
    else if (/原生/i.test(nativeLabel)) nativeKind = "native";
  }

  if (nativeKind === "native") {
    nativeStatus = `${nativeLabel || "疑似原生"}${
      registeredCountry && locatedCountry && !nativeCountryDiff ? "（登记国与定位国一致）" : ""
    }`;
  } else if (nativeKind === "broadcast") {
    nativeMismatch = true;
    nativeStatus = nativeCountryDiff
      ? `${nativeLabel || "疑似非原生 / 广播"}（登记 ${registeredCountry} / 定位 ${locatedCountry}）`
      : nativeLabel || "疑似非原生 / 广播";
  } else if (nativeCountryDiff) {
    nativeMismatch = true;
    nativeStatus = `无法判定（登记 ${registeredCountry} / 定位 ${locatedCountry}，疑似广播）`;
  } else if (nativeCheck?.note && /anycast/i.test(nativeCheck.note)) {
    nativeStatus = "无法判定（Anycast / 共享基础设施）";
  } else {
    nativeStatus = nativeCheck
      ? nativeLabel || "无法判定（原生证据不足）"
      : isHosting && residentialVerdict !== "真住宅"
      ? "机房广播段 / 共享出口（原生属性未核验）"
      : "原生属性未核验";
  }
  if (nativeMismatch) applyCap(68);

  const finalScore = clamp(Math.min(Math.round(score), cap), 10, 98);
  const finalGrade: IpAssessmentResult["grade"] =
    finalScore >= 80 ? "优质可用" : finalScore >= 55 ? "谨慎观察" : "高危慎用";

  const regionText = [country, city].filter(Boolean).join(" · ");
  const locationTz = regionText
    ? `${regionText}${timezone ? ` (${timezone})` : "（时区待确认）"}`
    : "地理位置暂不可用";

  let networkType = "网络类型待确认";
  if (isPrivate || isBogon) {
    networkType = "内网 / 保留地址";
  } else if (residentialVerdict === "真住宅") {
    networkType = "住宅宽带（真住宅四关通过）";
  } else if (isHosting || ipTypeKey === "datacenter") {
    networkType = `数据中心 / 机房段${cloudProvider ? `（${cloudProvider}）` : ""}`;
  } else if (isMobile || ipTypeKey === "mobile") {
    networkType = "移动蜂窝网络（共享出口）";
  } else if (residentialVerdict === "无法确认") {
    networkType =
      ipTypeKey === "residential" || /住宅|家宽/.test(ipTypeLabel)
        ? "住宅家宽候选（真住宅四关无法确认）"
        : `${ipTypeLabel || "非住宅网络"}（属性无法确认）`;
  } else if (residentialVerdict === "不是住宅") {
    networkType = ipTypeLabel ? `${ipTypeLabel}（非住宅）` : "非住宅网络（真住宅四关未通过）";
  } else if (ipTypeLabel) {
    networkType =
      ipTypeKey === "residential" || /住宅|家宽/.test(ipTypeLabel)
        ? "住宅家宽候选（真住宅四关未核验）"
        : ipTypeLabel;
  }

  let proxyFeature = "";
  if (isPrivate || isBogon) {
    proxyFeature = "内网 / 保留地址，无法作为跨境公共出口";
  } else {
    const proxyLabels: string[] = [];
    if (torExit) proxyLabels.push("Tor 匿名出口");
    if (isResidentialProxy) proxyLabels.push("住宅代理特征");
    if (isVpn || isProxy) proxyLabels.push("VPN / 代理转发特征");
    if (isRelay) proxyLabels.push("中继特征");
    if (isBotProxy) proxyLabels.push("Bot / 代理节点特征");
    if (proxyLabels.length > 0) {
      const prefix = proxySourceCount >= 2 ? "多源一致标记：" : "检测到";
      const label = `${prefix}${proxyLabels.join("、")}`;
      proxyFeature =
        isHosting || isMobile
          ? `${label}；叠加${isHosting ? "机房 / 云网络" : "移动蜂窝出口"}`
          : label;
    } else if (!hasAnyLiveData) {
      proxyFeature = "代理与路由特征数据暂不可用";
    } else if (residentialVerdict === "真住宅") {
      proxyFeature = "常规住宅网络路由特征，未发现代理标记";
    } else if (isHosting) {
      proxyFeature = "机房 / 云路由特征，未发现代理标记";
    } else if (isMobile) {
      proxyFeature = "移动蜂窝共享出口（CGNAT），未发现代理标记";
    } else if (residentialVerdict === "不是住宅") {
      proxyFeature = "非住宅网络路由，未发现代理标记";
    } else {
      proxyFeature = "未发现代理 / VPN 特征，住宅属性仍待确认";
    }
  }

  const riskParts: string[] = [];
  if (maliciousHitCount > 0) {
    if (maliciousHitList.length > 0) {
      const displayHits = maliciousHitList.slice(0, 3).join("、");
      riskParts.push(
        `恶意 DNSBL 命中 ${maliciousHitCount} 项：${displayHits}${
          maliciousHitList.length > 3 ? " 等" : ""
        }`
      );
    } else {
      riskParts.push(`恶意 DNSBL 命中 ${maliciousHitCount} 项`);
    }
  }
  if (offlineEvidence.length > 0) {
    riskParts.push(`离线情报命中：${offlineEvidence.join("、")}`);
  }
  if (riskParts.length === 0) {
    if (dnsblApplicable !== null) {
      const checked = dnsblSucceeded ?? Math.max(dnsblApplicable - dnsblFailed, 0);
      riskParts.push(
        dnsblFailed > 0
          ? `恶意 DNSBL 未命中（成功核验 ${checked}/${dnsblApplicable}，失败 ${dnsblFailed}）`
          : `恶意 DNSBL 0/${dnsblApplicable}`
      );
    } else if (blacklist) {
      riskParts.push("恶意 DNSBL 未命中");
    } else if (purity) {
      riskParts.push("公开黑名单未命中恶意记录");
    } else if (hasRiskLibraryData) {
      riskParts.push("公开风险库未命中明显恶意记录");
    } else {
      riskParts.push("公开风险库数据暂不可用");
    }
    if (blacklist?.offlineLists || purity?.flags) riskParts.push("离线情报未命中");
  }

  const providerRiskBits: string[] = [];
  if (abuseScore !== null && abuseScore >= 25) providerRiskBits.push(`AbuseIPDB ${Math.round(abuseScore)}%`);
  if (fraudScore !== null && fraudScore >= 30) {
    providerRiskBits.push(`IPQS 欺诈分 ${Math.round(fraudScore)}/100`);
  }
  if (proxyCheckRisk !== null && proxyCheckRisk >= 25) {
    providerRiskBits.push(`ProxyCheck 风险 ${Math.round(proxyCheckRisk)}/100`);
  }
  if (ipqcRiskScore !== null && ipqcRiskScore >= 40) {
    providerRiskBits.push(`IPQC 风控分 ${Math.round(ipqcRiskScore)}/100`);
  }
  if (ipqcInsufficientEvidence) providerRiskBits.push("IPQC 证据不足");
  if (ipqsRecentAbuse) providerRiskBits.push("IPQS 近期滥用标记");
  if (ipqsBot) providerRiskBits.push("IPQS Bot 标记");
  if (isAbuser) providerRiskBits.push("IPQC 滥用标记");
  if (maliciousHitCount === 0 && mailPolicyHitList.length > 0) {
    providerRiskBits.push(`邮件策略提示 ${mailPolicyHitList.length} 项（不扣分）`);
  }
  if (providerRiskBits.length > 0) riskParts.push(providerRiskBits.join(" / "));

  const recommendations: string[] = [];
  if (isPrivate || isBogon) {
    recommendations.push(
      "检测到内网或 RFC 保留地址，无法作为跨境 Instagram 的公共出口，请提交实际公网 IPv4 / IPv6。",
      "请在运营设备或代理出口侧查询公网出口 IP 后重新检测，不要把局域网地址当作节点 IP。",
      "多源风控结论仅适用于公网出口地址，本结果不应用于账号环境判断。"
    );
  } else if (!hasAnyLiveData) {
    recommendations.push(
      "实时多源风险接口暂不可用，本次分数仅按保守基线生成，不能据此判断节点可长期使用。",
      "请稍后重试；恢复数据源前不要用该结果执行新号注册、切换节点或高频互动。",
      "若必须继续运营，请优先复核真实住宅四关与恶意 DNSBL 结果，并保持现有节点不变。"
    );
  } else if (residentialVerdict === "真住宅" && finalScore >= 80) {
    recommendations.push(
      "IPQC 真住宅四关全部通过，已返回的多源风险结果未见恶意命中，可作为跨境 Instagram 的日常登录与发布环境。",
      "保持设备时区、语言与出口属地一致，避免出现“网络在欧美、设备在东八区”的矛盾信号。",
      "节点需长期固定、专号专用，避免多人共享或频繁切换国家 / 城市。"
    );
  } else {
    let primary = "";
    if (isTor) {
      primary =
        "检测到 Tor 匿名出口，平台通常直接判定为高风险；请立即停止在该环境登录、注册或切换 Instagram 账号。";
    } else if (isResidentialProxy) {
      primary =
        "检测到住宅代理特征，共享或转售住宅代理容易触发账号关联风控；建议更换独享、固定的真实住宅线路。";
    } else if (isVpn || isProxy) {
      primary =
        "检测到 VPN / 代理转发特征，可能触发 Instagram 180 天停用验证；请更换为固定、低欺诈分的住宅网络。";
    } else if (maliciousHitCount > 0 || offlineEvidence.length > 0) {
      primary = `该 IP 命中公开恶意风险记录（${[
        ...maliciousHitList,
        ...offlineEvidence,
      ]
        .slice(0, 3)
        .join("、")}）；建议更换出口，并排查设备或账号是否已被关联。`;
    } else if (isHosting) {
      primary =
        "该 IP 属于机房 / 云 / 非住宅网络，缺少住宅宽带证据，不适合新号注册与高频互动。";
    } else if (isMobile) {
      primary =
        "该 IP 属于移动蜂窝共享出口，不等于真住宅宽带；不建议作为需要长期固定的跨境运营节点。";
    } else if (abuseScore !== null && abuseScore >= 25) {
      primary = `AbuseIPDB 滥用置信度为 ${Math.round(abuseScore)}%，历史滥用记录会显著提高平台风控概率。`;
    } else if (fraudScore !== null && fraudScore >= 50) {
      primary = `IPQualityScore 欺诈分为 ${Math.round(fraudScore)}/100，存在较高代理或滥用风险。`;
    } else if (proxyCheckRisk !== null && proxyCheckRisk >= 50) {
      primary = `ProxyCheck 风险分为 ${Math.round(proxyCheckRisk)}/100，属于需要谨慎对待的出口。`;
    } else if (!hasScoreData) {
      primary =
        "纯净度评分数值缺失，无法完成多源综合评分；请稍后复测，不要仅凭黑名单结果判断节点可用性。";
    } else if (nativeMismatch) {
      primary =
        "RIR 登记国与地理定位国不一致，疑似广播 / 非原生出口；建议更换为登记与落地一致的节点。";
    } else if (residentialVerdict === "无法确认") {
      primary =
        "真住宅四关未能全部确认，住宅属性证据不足；建议更换可完成四关核验的固定节点。";
    } else if (!residentialVerdict) {
      primary =
        "真住宅四关核验未完成，无法确认住宅属性；建议稍后复测后再决定是否用于账号运营。";
    } else {
      primary = "综合纯净度未达到优质区间，节点仍存在需要复核的网络或风控信号。";
    }

    const severe =
      isTor ||
      isResidentialProxy ||
      maliciousHitCount > 0 ||
      offlineEvidence.length > 0 ||
      (abuseScore !== null && abuseScore >= 50) ||
      (fraudScore !== null && fraudScore >= 70);
    const action =
      finalScore < 55 || isHosting || isMobile || severe
        ? "建议更换为四关核验通过、低欺诈分且无恶意 DNSBL 命中的独享海外住宅固定线路，再进行账号操作。"
        : "若必须使用，建议先小流量复测；优先更换为四关核验通过、无恶意黑名单命中的独享海外住宅固定线路。";

    recommendations.push(primary, action);
    recommendations.push(
      "确保设备时区、语言与节点属地严格一致，坚持“一机一号一固定节点”，避免多人共享。"
    );
  }

  return {
    target: ip,
    score: finalScore,
    grade: finalGrade,
    sourcesUsed,
    optionalSourcesMissing,
    grid: {
      networkType,
      asnOrg: asnOrg || "未知 ASN / 运营商",
      locationTz,
      nativeStatus,
      riskHit: riskParts.join("；"),
      proxyFeature,
    },
    recommendations,
    disclaimer:
      "池子校对仅限于 ins 安全权重分析，不能代表 Meta 的数据库，并且池子如果有一个段送中，会影响整个 IP 的送中。",
  };
}
