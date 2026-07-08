import Link from "next/link";
import { Board } from "@/components/board";
import { EmptyState } from "@/components/doodles/empty-state";
import { NameForm } from "@/components/name-form";
import { BUBBLE_PRESS, BUBBLE_VARIANTS } from "@/components/ui/bubble";
import { normalizeCode } from "@/lib/codes";
import { getDb } from "@/lib/db";
import { getIdentity } from "@/lib/identity";
import { getSessionState } from "@/lib/session-state";

// Tout dépend du cookie et de la base : jamais de rendu statique.
export const dynamic = "force-dynamic";

export default async function SessionPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code: rawCode } = await params;
  const code = normalizeCode(decodeURIComponent(rawCode));
  const db = getDb();
  const session = code
    ? await db.session.findUnique({ where: { code }, select: { id: true, code: true } })
    : null;

  if (!session) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
        <EmptyState
          title="Partie introuvable"
          message="Vérifie le code — il a peut-être été mal recopié."
        >
          <Link
            href="/"
            className={`mt-2 px-5 py-3 font-bold ${BUBBLE_PRESS} ${BUBBLE_VARIANTS.primary}`}
          >
            Retour à l&apos;accueil
          </Link>
        </EmptyState>
      </main>
    );
  }

  const identity = await getIdentity();
  const user = identity
    ? await db.user.findUnique({ where: { id: identity.userId } })
    : null;

  if (!user) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-12">
        <header className="text-center">
          <h1 className="text-3xl font-extrabold tracking-tight">On t&apos;attend !</h1>
          <p className="mt-2 text-muted">
            Donne ton prénom pour rejoindre la partie{" "}
            <span className="font-mono tracking-[0.15em]">{session.code}</span>.
          </p>
        </header>
        <NameForm joinCode={session.code} />
      </main>
    );
  }

  // Lien automatique (spec §2) : ouvrir la partie avec son code = en devenir
  // membre, donc pouvoir cocher/décocher. Upsert idempotent.
  await db.sessionMember.upsert({
    where: { sessionId_userId: { sessionId: session.id, userId: user.id } },
    create: { sessionId: session.id, userId: user.id },
    update: {},
  });

  const state = await getSessionState(session.code);
  if (!state) {
    // Session supprimée entre les deux requêtes — cas théorique.
    return (
      <main className="flex flex-1 items-center justify-center px-6">
        <EmptyState message="Cette partie n'existe plus.">
          <Link
            href="/"
            className={`mt-2 px-5 py-3 font-bold ${BUBBLE_PRESS} ${BUBBLE_VARIANTS.primary}`}
          >
            Retour à l&apos;accueil
          </Link>
        </EmptyState>
      </main>
    );
  }

  return <Board initialState={state} />;
}
