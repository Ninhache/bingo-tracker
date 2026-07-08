import { NextRequest, NextResponse } from "next/server";
import { generateSessionCode, normalizeCode } from "@/lib/codes";
import { getDb, isUniqueViolation } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { getIdentity } from "@/lib/identity";
import { allowRequest, getClientIp } from "@/lib/rate-limit";

/** Nombre de tentatives en cas de collision de code (probabilité ~nulle). */
const CODE_ATTEMPTS = 5;

/**
 * POST /api/sessions — crée une nouvelle partie et y lie le créateur.
 * Corps optionnel : `{ fromCode?: string }` — marque la session d'origine
 * comme remplacée (bandeau « Nouvelle partie » chez les autres membres).
 * Répond `201 { code }`.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!allowRequest(`sessions:${ip}`, 6, 60_000)) {
    return jsonError(429, "rate_limited", "Trop de parties créées, attends une minute.");
  }

  const identity = await getIdentity();
  if (!identity) {
    return jsonError(401, "unauthenticated", "Identifie-toi d'abord avec un prénom.");
  }

  let fromCode: string | null = null;
  try {
    const body = (await req.json()) as { fromCode?: unknown };
    if (typeof body?.fromCode === "string") fromCode = normalizeCode(body.fromCode);
  } catch {
    // corps optionnel : un POST sans body est valide
  }

  const db = getDb();
  const user = await db.user.findUnique({ where: { id: identity.userId } });
  if (!user) {
    return jsonError(401, "unknown_user", "Identité inconnue, ré-identifie-toi.");
  }

  let session: { id: string; code: string } | null = null;
  for (let attempt = 0; attempt < CODE_ATTEMPTS && !session; attempt++) {
    const code = generateSessionCode();
    try {
      session = await db.session.create({
        data: {
          code,
          creatorId: user.id,
          members: { create: { userId: user.id } },
        },
        select: { id: true, code: true },
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      // collision de code : on retire un autre
    }
  }
  if (!session) {
    return jsonError(500, "code_generation_failed", "Impossible de générer un code, réessaie.");
  }

  if (fromCode) {
    // Seul un membre de la session d'origine peut la marquer comme remplacée,
    // et une seule fois (pas d'écrasement d'un remplacement existant).
    await db.session.updateMany({
      where: {
        code: fromCode,
        supersededById: null,
        members: { some: { userId: user.id } },
      },
      data: { supersededById: session.id },
    });
  }

  return NextResponse.json({ code: session.code }, { status: 201 });
}
