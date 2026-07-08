import { NextResponse } from "next/server";

/**
 * Réponse d'erreur JSON normalisée de l'API : `{ error: { code, message } }`.
 * @param status code HTTP
 * @param code identifiant machine stable (ex. `rate_limited`)
 * @param message message humain, affichable tel quel côté client
 */
export function jsonError(status: number, code: string, message: string): NextResponse {
  return NextResponse.json({ error: { code, message } }, { status });
}
