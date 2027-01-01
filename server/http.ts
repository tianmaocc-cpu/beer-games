import { NextResponse } from "next/server";
import { AppError } from "./errors.ts";

const HEADERS = { "cache-control": "private, no-store" };

export function jsonOk(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: HEADERS });
}

export function jsonError(err: unknown): NextResponse {
  if (err instanceof AppError) {
    const status =
      err.code === "ROOM_NOT_FOUND" ? 404 : err.code === "BUSY" || err.code === "TOO_MANY_ROOMS" ? 409 : 400;
    return NextResponse.json(
      { ok: false, error: err.code, message: err.message },
      { status, headers: HEADERS },
    );
  }
  console.error(err);
  return NextResponse.json(
    { ok: false, error: "INTERNAL", message: "服务器开小差了，再试一次。" },
    { status: 500, headers: HEADERS },
  );
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const len = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(len) && len > 32_000) {
    throw new AppError("PAYLOAD", "请求太大了。");
  }
  const body = (await request.json()) as unknown;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError("PAYLOAD", "请求格式不对。");
  }
  return body as Record<string, unknown>;
}
