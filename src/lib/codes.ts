import { randomInt } from "node:crypto";

/**
 * Codes de session — le code fait office de secret d'édition (spec §2) :
 * alphabet sans caractères ambigus (pas de I, L, O, 0, 1) et tirage CSPRNG,
 * soit 31^6 ≈ 890 M de combinaisons, non énumérables avec le rate-limiting.
 */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 6;
const CODE_PATTERN = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

/** Génère un code de session aléatoire, non devinable. */
export function generateSessionCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

/**
 * Normalise une saisie de code (trim + majuscules).
 * @returns le code normalisé, ou null si le format est invalide.
 */
export function normalizeCode(raw: string): string | null {
  const code = raw.trim().toUpperCase();
  return CODE_PATTERN.test(code) ? code : null;
}
