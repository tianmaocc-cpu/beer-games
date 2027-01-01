import { jsonError, jsonOk, readJson } from "../../../../../server/http.ts";
import { joinRoom } from "../../../../../server/room-service.ts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const grant = await joinRoom(
      String(body.code ?? ""),
      String(body.nickname ?? ""),
      typeof body.seatToken === "string" ? body.seatToken : undefined,
    );
    return jsonOk({ ok: true, ...grant });
  } catch (err) {
    return jsonError(err);
  }
}
