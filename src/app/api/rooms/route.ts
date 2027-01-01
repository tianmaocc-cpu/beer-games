import { jsonError, jsonOk, readJson } from "../../../../server/http.ts";
import { createRoom } from "../../../../server/room-service.ts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const grant = await createRoom(String(body.nickname ?? ""));
    return jsonOk({ ok: true, ...grant });
  } catch (err) {
    return jsonError(err);
  }
}
