import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Build autonome pour l'image Docker (spec §6) : .next/standalone embarque
  // le serveur et ses node_modules, pas besoin de npm install dans l'image finale.
  output: "standalone",
  // Racine explicite : un lockfile parasite ailleurs sur la machine ferait
  // sinon déduire une mauvaise racine (et un standalone mal structuré).
  turbopack: { root: projectRoot },
  outputFileTracingRoot: projectRoot,
};

export default nextConfig;
