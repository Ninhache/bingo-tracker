import Link from "next/link";
import { HomeActions } from "@/components/home-actions";
import { NameForm } from "@/components/name-form";
import { getDb } from "@/lib/db";
import { getIdentity } from "@/lib/identity";

// Tout dépend du cookie et de la base : jamais de rendu statique.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const identity = await getIdentity();
  const db = getDb();
  const user = identity
    ? await db.user.findUnique({ where: { id: identity.userId } })
    : null;

  if (!user) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-12">
        <header className="text-center">
          <h1 className="text-4xl font-medium tracking-tight">Bingo</h1>
          <p className="mt-2 text-muted">Suivi partagé des numéros sortis.</p>
        </header>
        <NameForm />
      </main>
    );
  }

  const memberships = await db.sessionMember.findMany({
    where: { userId: user.id },
    orderBy: { session: { createdAt: "desc" } },
    take: 15,
    select: {
      session: {
        select: { code: true, createdAt: true, _count: { select: { draws: true } } },
      },
    },
  });

  const dateFormat = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-8 px-6 py-10">
      <header>
        <h1 className="text-3xl font-medium tracking-tight">Salut {user.name}</h1>
        <p className="mt-1 text-sm text-muted">
          Crée une partie ou rejoins-en une avec son code.
        </p>
      </header>
      <HomeActions />
      <section aria-labelledby="my-games">
        <h2 id="my-games" className="text-sm text-muted">
          Tes parties
        </h2>
        {memberships.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            Aucune pour l&apos;instant — lance la première ce soir.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {memberships.map(({ session }) => (
              <li key={session.code}>
                <Link
                  href={`/s/${session.code}`}
                  className="flex items-center justify-between gap-3 rounded-lg bg-surface px-4 py-3 transition-colors duration-150 active:bg-raised"
                >
                  <span className="font-mono text-lg tracking-[0.2em]">
                    {session.code}
                  </span>
                  <span className="text-right text-sm text-muted">
                    {session._count.draws} tirage{session._count.draws > 1 ? "s" : ""} ·{" "}
                    {dateFormat.format(session.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
