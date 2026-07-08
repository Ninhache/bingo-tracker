import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Retourne le client Prisma partagé (singleton, mémorisé sur globalThis pour
 * survivre au hot-reload en dev). Initialisation paresseuse : jamais au
 * chargement du module, pour que `next build` n'exige pas DATABASE_URL.
 * @throws si DATABASE_URL est absente à la première utilisation.
 */
export function getDb(): PrismaClient {
  if (!globalForPrisma.prisma) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL manquante — voir .env.example");
    }
    globalForPrisma.prisma = new PrismaClient({ adapter: new PrismaPg(url) });
  }
  return globalForPrisma.prisma;
}

/**
 * Détecte une violation de contrainte d'unicité Prisma (code P2002),
 * par duck-typing pour ne pas dépendre des classes d'erreur générées.
 */
export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}
