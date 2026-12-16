import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

function isConfigured(value: string | undefined) {
  const normalized = value?.trim() ?? "";
  return normalized.length > 0 && !normalized.startsWith("change_me");
}

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "请先登录后台" }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    llm: {
      configured: isConfigured(process.env.LLM_API_KEY),
      model: process.env.LLM_MODEL || "deepseek-chat",
    },
    image: {
      configured: isConfigured(process.env.IMAGE_API_KEY),
      model: process.env.IMAGE_MODEL || "dall-e-3",
    },
  });
}
