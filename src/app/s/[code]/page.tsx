import Link from "next/link";
import { Board } from "@/components/board";
import { NameForm } from "@/components/name-form";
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
        <h1 className="text-2xl font-medium">Partie introuvable</h1>
        <p className="text-muted">Vérifie le code — il a peut-être été mal recopié.</p>
        <Link
          href="/"
          className="mt-2 rounded-lg bg-primary px-5 py-3 font-medium text-primary-ink"
        >
          Retour à l&apos;accueil
        </Link>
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
          <h1 className="text-3xl font-medium tracking-tight">On t&apos;attend !</h1>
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
        <p className="text-muted">Cette partie n&apos;existe plus.</p>
      </main>
    );
  }

  return <Board initialState={state} />;
}
