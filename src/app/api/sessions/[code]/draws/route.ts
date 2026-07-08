import { NextRequest, NextResponse } from "next/server";
import { isValidBingoNumber } from "@/lib/bingo";
import { normalizeCode } from "@/lib/codes";
import { getDb, isUniqueViolation } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { getIdentity } from "@/lib/identity";
import { allowRequest, getClientIp } from "@/lib/rate-limit";

/**
 * Autorisation commune aux mutations de tirages (spec §2) : identité valide
 * + lien à la session. Revérifié serveur à chaque appel — on ne fait jamais
 * confiance au client.
 */
async function authorize(
  rawCode: string,
): Promise<
  | { ok: true; sessionId: string; userId: string }
  | { ok: false; response: NextResponse }
> {
  const code = normalizeCode(rawCode);
  if (!code) {
    return { ok: false, response: jsonError(404, "unknown_session", "Partie introuvable.") };
  }
  const identity = await getIdentity();
  if (!identity) {
    return {
      ok: false,
      response: jsonError(401, "unauthenticated", "Identifie-toi d'abord avec un prénom."),
    };
  }
  const db = getDb();
  const session = await db.session.findUnique({ where: { code }, select: { id: true } });
  if (!session) {
    return { ok: false, response: jsonError(404, "unknown_session", "Partie introuvable.") };
  }
  const membership = await db.sessionMember.findUnique({
    where: { sessionId_userId: { sessionId: session.id, userId: identity.userId } },
  });
  if (!membership) {
    return {
      ok: false,
      response: jsonError(403, "not_member", "Ouvre d'abord la partie avec son code pour y être lié."),
    };
  }
  return { ok: true, sessionId: session.id, userId: identity.userId };
}

/** Extrait `number` du corps JSON ; null si invalide. */
async function readNumber(req: NextRequest): Promise<number | null> {
  try {
    const body = (await req.json()) as { number?: unknown };
    return isValidBingoNumber(body?.number) ? body.number : null;
  } catch {
    return null;
  }
}

/**
 * POST /api/sessions/[code]/draws — note un numéro comme sorti.
 * Corps : `{ number: 1..89 }`. Répond 201, ou 409 si déjà noté.
 */
export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ code: string }> },
) {
  const ip = getClientIp(req);
  if (!allowRequest(`draws:${ip}`, 60, 60_000)) {
    return jsonError(429, "rate_limited", "Trop d'actions, attends quelques secondes.");
  }

  const { code } = await ctx.params;
  const auth = await authorize(code);
  if (!auth.ok) return auth.response;

  const number = await readNumber(req);
  if (number === null) {
    return jsonError(400, "invalid_number", "Numéro invalide (entier entre 1 et 89).");
  }

  try {
    await getDb().draw.create({
      data: { sessionId: auth.sessionId, number, drawnById: auth.userId },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return jsonError(409, "already_drawn", `Le ${number} est déjà noté.`);
    }
    throw error;
  }
  return NextResponse.json({ number }, { status: 201 });
}

/**
 * DELETE /api/sessions/[code]/draws — retire un numéro noté par erreur.
 * Corps : `{ number: 1..89 }`. Répond 200, ou 404 si le numéro n'était pas noté.
 */
export async function DELETE(
  req: NextRequest,
  ctx: { params: Promise<{ code: string }> },
) {
  const ip = getClientIp(req);
  if (!allowRequest(`draws:${ip}`, 60, 60_000)) {
    return jsonError(429, "rate_limited", "Trop d'actions, attends quelques secondes.");
  }

  const { code } = await ctx.params;
  const auth = await authorize(code);
  if (!auth.ok) return auth.response;

  const number = await readNumber(req);
  if (number === null) {
    return jsonError(400, "invalid_number", "Numéro invalide (entier entre 1 et 89).");
  }

  const result = await getDb().draw.deleteMany({
    where: { sessionId: auth.sessionId, number },
  });
  if (result.count === 0) {
    return jsonError(404, "not_drawn", `Le ${number} n'était pas noté.`);
  }
  return NextResponse.json({ number });
}
