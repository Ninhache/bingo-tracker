/**
 * Recette « bubble sticker » de la DA Gartic Phone : angles très arrondis,
 * contour quasi-noir épais et ombre dure décalée (effet autocollant BD).
 * Source unique des classes — à composer, jamais à recopier inline
 * (cf. docs/specs/da-gartic-phone.md).
 */

/** Carte statique : cadre bubble sans retour au tap. */
export const BUBBLE_CARD =
  "rounded-2xl border-[3px] border-outline shadow-[4px_4px_0_0_var(--outline)]";

/**
 * Élément interactif : cadre bubble + effet « presse » au tap (l'élément
 * s'enfonce vers son ombre). La transition est neutralisée par le bloc
 * prefers-reduced-motion global de globals.css.
 */
export const BUBBLE_PRESS =
  `${BUBBLE_CARD} transition-transform duration-75 ` +
  "active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_var(--outline)]";

/** Remplissages/encres des trois intentions de la palette. */
export const BUBBLE_VARIANTS = {
  primary: "bg-primary text-primary-ink",
  neutral: "bg-surface text-ink",
  danger: "bg-danger text-danger-ink",
} as const;

export type BubbleVariant = keyof typeof BUBBLE_VARIANTS;
