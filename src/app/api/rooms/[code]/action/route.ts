import type { ClientMessage } from "../../../../../../shared/types.ts";
import { AppError } from "../../../../../../server/errors.ts";
import { jsonError, jsonOk, readJson } from "../../../../../../server/http.ts";
import { applyAction } from "../../../../../../server/room-service.ts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function asMessage(raw: unknown): ClientMessage {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new AppError("PAYLOAD", "请求格式不对。");
  }
  const type = (raw as { type?: unknown }).type;
  if (typeof type !== "string" || type.length === 0 || type.length > 40) {
    throw new AppError("PAYLOAD", "请求格式不对。");
  }
  return raw as ClientMessage;
}

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await context.params;
    const body = await readJson(request);
    const snap = await applyAction(code, String(body.seatToken ?? ""), asMessage(body.message));
    return jsonOk({ ok: true, ...snap });
  } catch (err) {
    return jsonError(err);
  }
}
