import { jsonOk } from "../../../../server/http.ts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET() {
  return jsonOk({ ok: true });
}
