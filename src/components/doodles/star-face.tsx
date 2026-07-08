/**
 * Étoile cartoon à visage — mascotte des numéros étoile (76–89).
 * SVG statique (Server Component, pas de "use client") ; les couleurs
 * viennent des tokens de la palette (globals.css).
 * @param className dimensionnement Tailwind (ex. "h-16 w-16").
 */
export function StarFace({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label="Numéro étoile"
      className={className}
    >
      <polygon
        points="32,6 39.6,23.5 58.6,25.3 44.4,38 48.5,56.7 32,47 15.5,56.7 19.6,38 5.4,25.3 24.4,23.5"
        fill="var(--star)"
        stroke="var(--outline)"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle cx="26.5" cy="31" r="2.6" fill="var(--outline)" />
      <circle cx="37.5" cy="31" r="2.6" fill="var(--outline)" />
      <path
        d="M25.5 38 Q32 44 38.5 38"
        fill="none"
        stroke="var(--outline)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
