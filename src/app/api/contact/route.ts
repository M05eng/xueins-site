import { NextResponse } from "next/server";
import { sendContactEmail } from "@/lib/mail";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { type, name, contact, subject, details } = body || {};
    if (!name || !contact || !details) {
      return NextResponse.json({ error: "请完整填写称呼、联系方式与具体说明" }, { status: 400 });
    }
    const res = await sendContactEmail({
      type: type === "appeal" ? "appeal" : "consulting",
      name: String(name).trim(),
      contact: String(contact).trim(),
      subject: String(subject || "官网咨询").trim(),
      details: String(details).trim(),
    });
    if (!res.delivered) {
      return NextResponse.json(
        { error: "邮件发送未成功，请稍后重试或直接邮件联系", ...res },
        { status: 503 }
      );
    }
    return NextResponse.json({ ok: true, ...res });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "提交失败，请稍后重试";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
