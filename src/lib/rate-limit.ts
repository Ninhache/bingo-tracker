/**
 * Rate-limiting en mémoire, fenêtre fixe par clé (spec §2).
 * Suffisant pour un POC mono-instance ; à remplacer par Redis si
 * l'app passe en multi-instances (chaque instance a ses compteurs).
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/** Au-delà, on purge les buckets expirés pour borner la mémoire. */
const PURGE_THRESHOLD = 10_000;

/**
 * Comptabilise une requête pour `key`.
 * @param key clé de limitation (ex. `sessions:1.2.3.4`)
 * @param limit nombre de requêtes autorisées par fenêtre
 * @param windowMs durée de la fenêtre en millisecondes
 * @returns true si la requête est autorisée, false si la limite est atteinte.
 */
export function allowRequest(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size > PURGE_THRESHOLD) {
      for (const [k, b] of buckets) {
        if (b.resetAt <= now) buckets.delete(k);
      }
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

/**
 * Extrait l'IP cliente d'une requête servie derrière le reverse proxy
 * (première entrée de X-Forwarded-For, sinon X-Real-IP).
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}
