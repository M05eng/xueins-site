import nodemailer from "nodemailer";
import dns from "dns/promises";
import net from "net";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

const GMAIL_SMTP_FALLBACK_IPS = [
  "108.177.98.109",
  "192.179.26.108",
  "142.251.16.109",
  "142.251.179.109",
  "172.253.117.108",
];

interface MailDeliveryResult {
  delivered: boolean;
  mode: "smtp" | "dev-logged";
  to: string;
}

function isTcpReachable(host: string, port: number, timeoutMs = 3000) {
  return new Promise<boolean>((resolve) => {
    const socket = net.connect({ host, port });
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs, () => finish(false));
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });
}

async function resolveSmtpTarget(host: string, port: number) {
  const configuredServername = process.env.SMTP_TLS_SERVERNAME?.trim();
  if (net.isIP(host)) {
    return { host, port, servername: configuredServername || undefined };
  }

  const extraFallbackIps = (process.env.SMTP_FALLBACK_IPS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const isGmail = host.toLowerCase() === "smtp.gmail.com";
  if (!isGmail && extraFallbackIps.length === 0) {
    return { host, port, servername: undefined };
  }

  const candidates = new Set<string>();
  try {
    (await dns.resolve4(host)).forEach((ip) => candidates.add(ip));
  } catch {
    // Fall through to the OS resolver and the static Gmail candidates.
  }
  try {
    const lookedUp = await dns.lookup(host, { all: true, family: 4 });
    lookedUp.forEach((item) => candidates.add(item.address));
  } catch {
    // Fall through to the static Gmail candidates.
  }

  extraFallbackIps.forEach((ip) => candidates.add(ip));
  if (isGmail) GMAIL_SMTP_FALLBACK_IPS.forEach((ip) => candidates.add(ip));

  if (candidates.size > 0) {
    const checks = await Promise.all(
      Array.from(candidates).map(async (ip) => ({
        ip,
        reachable: await isTcpReachable(ip, port),
      }))
    );
    const reachable = checks.find((item) => item.reachable);
    if (reachable) {
      return { host: reachable.ip, port, servername: host };
    }
  }

  return { host, port, servername: undefined };
}

async function sendMail(input: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  logLabel?: string;
}): Promise<MailDeliveryResult> {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  if (!input.to || !host || !user || !pass) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`邮件配置不完整，${input.logLabel || "邮件"}未发送`);
    }
    console.log(
      `[Mail Dev Mode] SMTP 未配置，${input.logLabel || "邮件"}内容如下：\n`,
      input.text
    );
    return { delivered: false, mode: "dev-logged", to: input.to || "" };
  }

  const port = Number(process.env.SMTP_PORT || 465);
  const target = await resolveSmtpTarget(host, port);
  const transporter = nodemailer.createTransport({
    host: target.host,
    port: target.port,
    secure: target.port === 465,
    auth: { user, pass },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
    ...(target.servername ? { tls: { servername: target.servername } } : {}),
  });

  try {
    await transporter.sendMail({
      from: `"${SITE_NAME} 官网" <${user}>`,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
  } catch (error) {
    console.error(
      "[Mail] 发送失败：",
      error instanceof Error ? error.message : error
    );
    throw error;
  }

  return { delivered: true, mode: "smtp", to: input.to };
}

export async function sendContactEmail(payload: {
  type: "consulting" | "appeal";
  name: string;
  contact: string;
  subject: string;
  details: string;
}) {
  const to = process.env.CONTACT_TO_EMAIL?.trim() || "";
  const titlePrefix = payload.type === "appeal" ? "【账号异常申诉工单】" : "【深度定制咨询】";
  const textBody = [
    `来源类型：${payload.type === "appeal" ? "隐藏申诉子页 (/support/appeal)" : "深度咨询页 (/consulting)"}`,
    `称呼/公司：${payload.name}`,
    `联系邮箱/方式：${payload.contact}`,
    `主题/异常类型：${payload.subject}`,
    `详细说明：`,
    payload.details,
  ].join("\n\n");

  return sendMail({
    to,
    subject: `${titlePrefix}${payload.subject} - ${payload.name}`,
    text: textBody,
    logLabel: "工单",
  });
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendVerificationEmail(to: string, token: string) {
  const link = `${SITE_URL}/verify-email#token=${encodeURIComponent(token)}`;
  const subject = `【${SITE_NAME}】请验证你的邮箱`;
  const text = [
    "你好，",
    "",
    `感谢注册 ${SITE_NAME}。请点击下面的链接验证邮箱：`,
    link,
    "",
    "链接 24 小时内有效。如果不是你本人操作，请忽略此邮件。",
    "",
    SITE_NAME,
    SITE_URL,
  ].join("\n");
  const html = `<p>你好，</p>
<p>感谢注册 ${escapeHtml(SITE_NAME)}。请点击下面的按钮验证邮箱：</p>
<p><a href="${link}" style="display:inline-block;padding:12px 22px;border-radius:8px;background:#1E4ED8;color:#ffffff;text-decoration:none;font-weight:600;">验证邮箱</a></p>
<p>或复制以下链接到浏览器打开：<br /><a href="${link}">${link}</a></p>
<p>链接 24 小时内有效。如果不是你本人操作，请忽略此邮件。</p>
<p>${escapeHtml(SITE_NAME)}<br />${SITE_URL}</p>`;

  return sendMail({
    to,
    subject,
    text,
    html,
    logLabel: "邮箱验证邮件",
  });
}

export async function sendPasswordResetEmail(to: string, token: string) {
  const link = `${SITE_URL}/reset-password#token=${encodeURIComponent(token)}`;
  const subject = `【${SITE_NAME}】重置登录密码`;
  const text = [
    "你好，",
    "",
    `我们收到了一条重置 ${SITE_NAME} 账号登录密码的请求。请点击下面的链接设置新密码：`,
    link,
    "",
    "链接 30 分钟内有效。如果不是你本人操作，请忽略此邮件，你的密码不会被修改。",
    "",
    SITE_NAME,
    SITE_URL,
  ].join("\n");
  const html = `<p>你好，</p>
<p>我们收到了一条重置 ${escapeHtml(SITE_NAME)} 账号登录密码的请求。请点击下面的按钮设置新密码：</p>
<p><a href="${link}" style="display:inline-block;padding:12px 22px;border-radius:8px;background:#1E4ED8;color:#ffffff;text-decoration:none;font-weight:600;">设置新密码</a></p>
<p>或复制以下链接到浏览器打开：<br /><a href="${link}">${link}</a></p>
<p>链接 30 分钟内有效。如果不是你本人操作，请忽略此邮件，你的密码不会被修改。</p>
<p>${escapeHtml(SITE_NAME)}<br />${SITE_URL}</p>`;

  return sendMail({
    to,
    subject,
    text,
    html,
    logLabel: "密码重置邮件",
  });
}
