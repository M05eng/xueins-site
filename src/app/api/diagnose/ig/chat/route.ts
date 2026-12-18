import { NextResponse } from "next/server";
import {
  chatIgDiagnosis,
  type IgAccountSnapshot,
  type IgChatHistoryItem,
} from "@/lib/ai";
import { InstagramDataError } from "@/lib/instagram";
import {
  claimIgChatTurn,
  getIgChatSession,
  normalizeIgHandle,
  releaseIgChatTurn,
} from "@/lib/ig-chat";

export const runtime = "nodejs";

const MAX_MESSAGE_LENGTH = 800;
const MAX_HISTORY_MESSAGES = 10;
const MAX_HISTORY_CONTENT_LENGTH = 6000;
const MAX_SNAPSHOT_JSON_LENGTH = 120000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isIgAccountSnapshot(value: unknown): value is IgAccountSnapshot {
  return (
    isRecord(value) &&
    typeof value.handle === "string" &&
    Array.isArray(value.latestPosts) &&
    Array.isArray(value.latestReels)
  );
}

function sanitizeHistory(value: unknown): IgChatHistoryItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is Record<string, unknown> =>
        isRecord(item) &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" &&
        item.content.trim().length > 0
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map((item) => ({
      role: item.role === "user" ? ("user" as const) : ("assistant" as const),
      content: String(item.content).trim().slice(0, MAX_HISTORY_CONTENT_LENGTH),
    }));
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式不正确" }, { status: 400 });
  }
  if (!isRecord(body)) {
    return NextResponse.json({ error: "请求格式不正确" }, { status: 400 });
  }

  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!sessionId) {
    return NextResponse.json(
      { error: "本次对话会话不存在，请重新抓取账号。" },
      { status: 404 }
    );
  }
  if (!message) {
    return NextResponse.json({ error: "请输入要追问的问题" }, { status: 400 });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: `追问内容请控制在 ${MAX_MESSAGE_LENGTH} 字以内` },
      { status: 400 }
    );
  }
  const snapshot = body.snapshot;
  if (!isIgAccountSnapshot(snapshot)) {
    return NextResponse.json({ error: "账号快照数据不完整" }, { status: 400 });
  }
  if (
    JSON.stringify(snapshot).length > MAX_SNAPSHOT_JSON_LENGTH
  ) {
    return NextResponse.json({ error: "账号快照数据过大" }, { status: 400 });
  }

  const session = getIgChatSession(sessionId);
  if (!session) {
    return NextResponse.json(
      { error: "本次对话会话已失效，请重新抓取账号后再试。" },
      { status: 404 }
    );
  }
  if (
    normalizeIgHandle(snapshot.handle) !== normalizeIgHandle(session.handle)
  ) {
    return NextResponse.json({ error: "账号快照与当前会话不一致" }, { status: 400 });
  }

  const history = sanitizeHistory(body.history);
  const claim = claimIgChatTurn(sessionId);
  if (!claim.ok) {
    if (claim.reason === "missing") {
      return NextResponse.json(
        { error: "本次对话会话已失效，请重新抓取账号后再试。" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      {
        code: "IG_CHAT_LIMIT_REACHED",
        error:
          "本次 3 轮免费深度分析已结束。如需人工 1v1 深度诊断或陪跑支持，可前往深度咨询。",
        remainingFollowUps: 0,
      },
      { status: 429 }
    );
  }

  try {
    const reply = await chatIgDiagnosis({
      snapshot,
      history,
      message,
    });
    return NextResponse.json({
      reply,
      remainingFollowUps: claim.remaining,
      sessionId,
    });
  } catch (error: unknown) {
    releaseIgChatTurn(sessionId);
    const errorMessage =
      error instanceof Error ? error.message : "AI 对话失败，请稍后重试";
    return NextResponse.json(
      { error: errorMessage },
      { status: error instanceof InstagramDataError ? error.status : 500 }
    );
  }
}
