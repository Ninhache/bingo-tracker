/**
 * Règles du bingo — voir docs/specs/bingo-tracker.md §1.
 * Numéros classiques : 1–75. Numéros étoile (lots spéciaux) : 76–89.
 */
export const MIN_NUMBER = 1;
export const MAX_CLASSIC_NUMBER = 75;
export const MIN_STAR_NUMBER = 76;
export const MAX_NUMBER = 89;

/** Longueur maximale d'un prénom — borne anti-abus, cf. spec §2. */
export const MAX_NAME_LENGTH = 30;

/** Un numéro étoile joue les lots spéciaux (76–89). */
export function isStarNumber(n: number): boolean {
  return n >= MIN_STAR_NUMBER;
}

/**
 * Garde de validation côté serveur : entier dans [1, 89].
 * (Contrainte non exprimable dans le schéma Prisma.)
 */
export function isValidBingoNumber(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= MIN_NUMBER &&
    value <= MAX_NUMBER
  );
}

/**
 * Valide et normalise un prénom saisi (trim, espaces internes réduits).
 * @returns le prénom normalisé, ou null si invalide (vide ou > 30 caractères).
 */
export function normalizeName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > MAX_NAME_LENGTH) return null;
  return name;
}
