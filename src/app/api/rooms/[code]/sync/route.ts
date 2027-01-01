import { jsonError, jsonOk, readJson } from "../../../../../../server/http.ts";
import { syncSeat } from "../../../../../../server/room-service.ts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await context.params;
    const body = await readJson(request);
    const snap = await syncSeat(code, String(body.seatToken ?? ""));
    return jsonOk({ ok: true, ...snap });
  } catch (err) {
    return jsonError(err);
  }
}
