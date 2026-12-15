import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getClientIp, getIpQuotaStatus } from "@/lib/quota";

export async function GET(req: Request) {
  const user = getCurrentUser();
  const ip = getClientIp(req);
  const quota = getIpQuotaStatus(ip);
  return NextResponse.json({ user, quota });
}
