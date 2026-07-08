# Todo — Bingo Tracker

Spec de référence : `docs/specs/bingo-tracker.md`

## Plan

- [x] Scaffold Next.js 16 (TS, Tailwind, App Router, src-dir, standalone)
- [x] Dépendances : prisma 7, @prisma/client, @prisma/adapter-pg, jose
- [x] Schéma Prisma (users, sessions, session_members, draws) + singleton client lazy
- [x] Lib : identité cookie signé (jose), génération de codes CSPRNG, rate-limit mémoire, constantes numéros
- [x] API : /api/me, /api/sessions, /api/sessions/[code], /api/sessions/[code]/draws
- [x] UI : home (prénom / mes parties / rejoindre), page session (héros dernier numéro, grille triée, vue chrono, cocher/décocher 2-taps, nouvelle partie, partage)
- [x] Palette impeccable (seed cobalt 240°, thème sombre pur, or pour les étoiles) + cibles 48px, reduced-motion
- [x] Vérification locale : postgres jetable, build prod, parcours complet à 3 navigateurs
- [x] Dockerfile standalone + snippet docker-compose (README) + .env.example + README déploiement

## Review

**Vérifié en conditions réelles** (build prod + `next start` + 3 contextes navigateur) :

- Création d'identité (Neo, Cécile, Léa), création de partie, code 6 caractères.
- Rejoindre par lien : formulaire prénom → liaison automatique → grille.
- Cocher (42, 7, 80★, 81★, 89★, 3) — propagation entre navigateurs en ≤ 3 s.
- Décocher : 2-taps avec fenêtre de confirmation 3 s (le 1ᵉʳ tap arme, expire seul).
- Nouvelle partie : 2-taps → nouveau code, bandeau « Rejoindre » chez les autres membres, bascule en un tap.
- Sécurité : 401 sans cookie, 400 sur prénom/numéro invalides, 404 code inconnu, 429 après 20 résolutions échouées/min/IP.
- Responsive 320 px : 5 colonnes, pas de débordement horizontal.

**Notes** :

- Les clics « pointeur » automatisés (Playwright) rataient parfois les boutons
  hors viewport (auto-scroll) ; les clics DOM et l'usage réel fonctionnent —
  artefact d'outillage, pas de bug app.
- Suggestions d'observabilité (OTel) volontairement écartées : POC mono-conteneur,
  erreurs sur stdout → `docker logs`.
- Base de dev jetable : conteneur `bingo-dev-pg` (127.0.0.1:5544).
