import nodemailer from "nodemailer";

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

  const transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user, pass },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });

  await transporter.sendMail({
    from: `"大头哥讲ins 官网" <${user}>`,
    to,
    subject: `${titlePrefix}${payload.subject} - ${payload.name}`,
    text: textBody,
  });

  return { delivered: true, mode: "smtp", to };
}
