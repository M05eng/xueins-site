import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getClientIp,
  getIpQuotaStatus,
  getUserQuotaStatus,
} from "@/lib/quota";

export async function GET(req: Request) {
  const user = getCurrentUser();
  const ip = getClientIp(req);
  const quota = user ? getUserQuotaStatus(user.id) : getIpQuotaStatus(ip);
  return NextResponse.json({ user, quota });
}
