import { getDb } from "@/lib/db";

/**
 * État d'une session tel qu'exposé au client — même forme pour le rendu
 * serveur initial (page /s/[code]) et le polling (GET /api/sessions/[code]).
 */
export type SessionState = {
  code: string;
  createdAt: string;
  /** Tirages dans l'ordre d'apparition (le plus ancien en premier). */
  draws: { number: number; drawnAt: string }[];
  members: { name: string }[];
  /** Code de la partie qui remplace celle-ci, si « Nouvelle partie » a été lancée. */
  supersededByCode: string | null;
};

/**
 * Charge l'état complet d'une session par son code (déjà normalisé).
 * @returns l'état sérialisable, ou null si le code ne correspond à rien.
 */
export async function getSessionState(code: string): Promise<SessionState | null> {
  const db = getDb();
  const session = await db.session.findUnique({
    where: { code },
    include: {
      draws: {
        orderBy: { drawnAt: "asc" },
        select: { number: true, drawnAt: true },
      },
      members: {
        orderBy: { joinedAt: "asc" },
        select: { user: { select: { name: true } } },
      },
      supersededBy: { select: { code: true } },
    },
  });
  if (!session) return null;
  return {
    code: session.code,
    createdAt: session.createdAt.toISOString(),
    draws: session.draws.map((d) => ({
      number: d.number,
      drawnAt: d.drawnAt.toISOString(),
    })),
    members: session.members.map((m) => ({ name: m.user.name })),
    supersededByCode: session.supersededBy?.code ?? null,
  };
}
