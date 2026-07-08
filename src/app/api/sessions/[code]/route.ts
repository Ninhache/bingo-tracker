import { NextRequest, NextResponse } from "next/server";
import { normalizeCode } from "@/lib/codes";
import { jsonError } from "@/lib/http";
import { allowRequest, getClientIp } from "@/lib/rate-limit";
import { getSessionState } from "@/lib/session-state";

/**
 * GET /api/sessions/[code] — état complet de la partie (endpoint de polling).
 * Lecture libre : détenir le code suffit (spec §2). Seules les résolutions
 * *échouées* sont rate-limitées, pour bloquer l'énumération de codes sans
 * jamais étrangler le polling légitime (30 req/min/participant).
 */
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code: rawCode } = await ctx.params;
  const code = normalizeCode(rawCode);
  const state = code ? await getSessionState(code) : null;

  if (!state) {
    const ip = getClientIp(req);
    if (!allowRequest(`resolve-fail:${ip}`, 20, 60_000)) {
      return jsonError(429, "rate_limited", "Trop de codes invalides, attends une minute.");
    }
    return jsonError(404, "unknown_session", "Partie introuvable.");
  }

  return NextResponse.json(state);
}
