import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

/**
 * Identité légère (spec §2) : un prénom + un user_id portés par un JWT
 * HS256 dans un cookie HttpOnly. Pas de mot de passe — perdre le cookie,
 * c'est repartir avec une nouvelle identité.
 */

const COOKIE_NAME = "bingo_identity";
const COOKIE_MAX_AGE_S = 60 * 60 * 24 * 365; // 1 an — durée d'une identité

export type Identity = { userId: string; name: string };

/** @throws si SESSION_SECRET est absente ou trop courte pour signer quoi que ce soit. */
function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "SESSION_SECRET manquante ou trop courte (32 caractères minimum) — voir .env.example",
    );
  }
  return new TextEncoder().encode(secret);
}

/**
 * Lit et vérifie l'identité portée par le cookie signé.
 * @returns l'identité, ou null si le cookie est absent, expiré ou falsifié.
 */
export async function getIdentity(): Promise<Identity | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.sub !== "string" || typeof payload.name !== "string") {
      return null;
    }
    return { userId: payload.sub, name: payload.name };
  } catch {
    return null;
  }
}

/**
 * Signe et pose le cookie d'identité (1 an).
 * À appeler uniquement depuis un Route Handler ou une Server Action
 * (les Server Components ne peuvent pas écrire de cookies).
 */
export async function setIdentityCookie(identity: Identity): Promise<void> {
  const token = await new SignJWT({ name: identity.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(identity.userId)
    .setIssuedAt()
    .setExpirationTime("365d")
    .sign(getSecretKey());
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: COOKIE_MAX_AGE_S,
    path: "/",
  });
}
