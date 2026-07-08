import type { ReactNode } from "react";

/**
 * État vide loufoque : une boule de bingo perplexe et son message.
 * Réservé aux écrans hors partie active (partie introuvable/supprimée,
 * home sans parties) — le plateau reste sobre pendant le jeu.
 * @param title titre optionnel (rendu en h1 si présent)
 * @param message texte explicatif affiché sous le doodle
 * @param children action optionnelle (lien retour, CTA…)
 */
export function EmptyState({
  title,
  message,
  children,
}: {
  title?: string;
  message: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <LostBall className="h-24 w-24" />
      {title && <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>}
      <p className="text-muted">{message}</p>
      {children}
    </div>
  );
}

/** Boule de bingo perplexe (privée à EmptyState) — SVG statique décoratif. */
function LostBall({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true" className={className}>
      <circle
        cx="48"
        cy="50"
        r="38"
        fill="var(--primary)"
        stroke="var(--outline)"
        strokeWidth="5"
      />
      <circle cx="34" cy="27" r="3.4" fill="var(--outline)" />
      <circle cx="62" cy="27" r="3.4" fill="var(--outline)" />
      <path
        d="M28 19 l9 4 M68 19 l-9 4"
        fill="none"
        stroke="var(--outline)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle
        cx="48"
        cy="50"
        r="19"
        fill="var(--ink)"
        stroke="var(--outline)"
        strokeWidth="4"
      />
      <text
        x="48"
        y="59"
        textAnchor="middle"
        fontSize="26"
        fontWeight="800"
        fill="var(--outline)"
      >
        ?
      </text>
      <path
        d="M40 79 q8 6 16 0"
        fill="none"
        stroke="var(--outline)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M82 14 q6 8 0 12 q-6 -4 0 -12"
        fill="var(--ink)"
        stroke="var(--outline)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}
