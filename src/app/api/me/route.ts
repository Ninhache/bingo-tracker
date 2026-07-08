import { NextRequest, NextResponse } from "next/server";
import { normalizeName } from "@/lib/bingo";
import { normalizeCode } from "@/lib/codes";
import { getDb } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { setIdentityCookie } from "@/lib/identity";
import { allowRequest, getClientIp } from "@/lib/rate-limit";

/**
 * POST /api/me — crée une identité légère (prénom) et pose le cookie signé.
 * Corps : `{ name: string, joinCode?: string }`. Si `joinCode` pointe vers
 * une session existante, l'identité y est liée dans la foulée (spec §2).
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!allowRequest(`me:${ip}`, 10, 60_000)) {
    return jsonError(429, "rate_limited", "Trop de tentatives, réessaie dans une minute.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "invalid_json", "Corps JSON invalide.");
  }
  const { name: rawName, joinCode: rawJoinCode } = (body ?? {}) as {
    name?: unknown;
    joinCode?: unknown;
  };

  const name = normalizeName(rawName);
  if (!name) {
    return jsonError(400, "invalid_name", "Prénom requis (30 caractères max).");
  }

  const db = getDb();
  const user = await db.user.create({ data: { name } });

  if (typeof rawJoinCode === "string") {
    const code = normalizeCode(rawJoinCode);
    if (code) {
      const session = await db.session.findUnique({ where: { code }, select: { id: true } });
      if (session) {
        await db.sessionMember.create({
          data: { sessionId: session.id, userId: user.id },
        });
      }
    }
  }

  await setIdentityCookie({ userId: user.id, name });
  return NextResponse.json({ userId: user.id, name }, { status: 201 });
}
