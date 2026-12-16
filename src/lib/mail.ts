import nodemailer from "nodemailer";
import dns from "dns/promises";
import net from "net";

const GMAIL_SMTP_FALLBACK_IPS = [
  "108.177.98.109",
  "192.179.26.108",
  "142.251.16.109",
  "142.251.179.109",
  "172.253.117.108",
];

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

export async function sendContactEmail(payload: {
  type: "consulting" | "appeal";
  name: string;
  contact: string;
  subject: string;
  details: string;
}) {
  const to = process.env.CONTACT_TO_EMAIL?.trim();
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  const titlePrefix = payload.type === "appeal" ? "【账号异常申诉工单】" : "【深度定制咨询】";
  const textBody = [
    `来源类型：${payload.type === "appeal" ? "隐藏申诉子页 (/support/appeal)" : "深度咨询页 (/consulting)"}`,
    `称呼/公司：${payload.name}`,
    `联系邮箱/方式：${payload.contact}`,
    `主题/异常类型：${payload.subject}`,
    `详细说明：`,
    payload.details,
  ].join("\n\n");

  if (!to || !host || !user || !pass) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("邮件配置不完整，工单未发送");
    }
    console.log("[Mail Dev Mode] SMTP 未配置，工单内容如下：\n", textBody);
    return { delivered: false, mode: "dev-logged", to: to || "" };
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
      from: `"大头哥讲ins 官网" <${user}>`,
      to,
      subject: `${titlePrefix}${payload.subject} - ${payload.name}`,
      text: textBody,
    });
  } catch (error) {
    console.error(
      "[Mail] 发送失败：",
      error instanceof Error ? error.message : error
    );
    throw error;
  }

  return { delivered: true, mode: "smtp", to };
}
