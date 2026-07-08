/**
 * Gribouillis décoratifs (vague lime, zigzag rose, bulle jaune, étincelle)
 * à poser en absolu derrière un titre. Purement ornemental : aria-hidden,
 * aucun pointeur — la lisibilité du texte prime toujours (PRODUCT.md).
 * @param className positionnement/opacité depuis le parent
 *   (ex. "pointer-events-none absolute … opacity-50").
 */
export function Squiggles({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 100" aria-hidden="true" className={className}>
      <path
        d="M14 66 q12 -22 24 0 t24 0 t24 0"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M148 22 l11 -11 l11 11 l11 -11"
        fill="none"
        stroke="var(--danger-soft)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="222"
        cy="58"
        r="8"
        fill="none"
        stroke="var(--star)"
        strokeWidth="5"
      />
      <path
        d="M52 18 v14 M45 25 h14"
        fill="none"
        stroke="var(--star)"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
