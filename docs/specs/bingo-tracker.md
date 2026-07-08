# Spec — Bingo Tracker (`bingo.ninhache.fr`)

> POC d'un tracker de tirage partagé pour les soirées bingo drag queen.
> Voir `PRODUCT.md` pour le contexte produit et les principes de design.

## 1. Concept

- Une **session** = une partie de bingo. Elle est créée par un utilisateur et identifiée par un **code court partageable**.
- Un **tirage** (draw) = un numéro annoncé, noté dans la session. Une session contient N tirages.
- Numéros **classiques 1–75** et **étoile 76–89** (mêmes grilles, lots différents) — les étoiles sont affichées distinctement (⭐ + couleur).
- « Remettre à zéro » = créer une **nouvelle session** (nouveau code). Les anciennes sessions restent en base (pas d'UI d'historique dans le POC).

## 2. Identité & droits

- **Identité légère** : première visite → saisie d'un prénom → cookie signé longue durée portant un `user_id`. Pas de mot de passe, pas de compte récupérable (perte cookie = nouvelle identité).
- **Rejoindre via code** = être automatiquement **lié** à la session (elle apparaît sur ta home). Si pas encore de prénom, on le demande à ce moment-là.
- **Droits** : quiconque est lié à une session (donc quiconque a le code) peut **cocher et décocher** les tirages. Décision assumée : le code est le secret d'édition.

### Garde-fous (le site est public, le VPS ne doit pas être une porte ouverte)

- Codes de session : 6 caractères, alphabet non ambigu (`ABCDEFGHJKMNPQRSTUVWXYZ23456789`), générés par CSPRNG → non devinables, non énumérables.
- Rate-limiting (en mémoire, par IP) sur : création de session, résolution de code, création d'identité.
- Bornes dures : prénom ≤ 30 car., ≤ 89 tirages par session (contrainte d'unicité), numéro validé ∈ [1, 89] côté serveur.
- Toute mutation revérifie les droits **côté serveur** (cookie signé + lien à la session). Jamais de confiance au client ni au seul proxy/middleware (historique de CVE de bypass sur Next).
- User Postgres dédié, limité à la database `bingo`.
- Aucune donnée sensible stockée (prénoms et numéros de bingo).

## 3. Modèle de données (Prisma / Postgres)

```
users
  id          uuid PK (défaut random)
  name        varchar(30) NOT NULL
  created_at  timestamptz NOT NULL défaut now()

sessions
  id             uuid PK
  code           varchar(6) UNIQUE NOT NULL
  creator_id     uuid FK → users.id NOT NULL
  superseded_by  uuid FK → sessions.id NULL — pointée quand une « nouvelle partie » la remplace
  created_at     timestamptz NOT NULL défaut now()

session_members
  session_id  uuid FK → sessions.id
  user_id     uuid FK → users.id
  joined_at   timestamptz NOT NULL défaut now()
  PK (session_id, user_id)

draws
  id          uuid PK
  session_id  uuid FK → sessions.id NOT NULL
  number      smallint NOT NULL  — CHECK 1..89
  drawn_by    uuid FK → users.id NOT NULL
  drawn_at    timestamptz NOT NULL défaut now()
  UNIQUE (session_id, number)
```

## 4. Routes & flux

| Route | Rôle |
|---|---|
| `/` | Sans identité : saisie du prénom. Avec identité : « Salut {prénom} », liste de tes sessions (créées + rejointes, plus récentes d'abord), bouton **Nouvelle partie**, champ **Rejoindre par code**. |
| `/s/[code]` | La partie. Sans identité : demande le prénom puis lie. Avec identité : lie automatiquement et affiche la grille. |
| `/api/*` | Route handlers JSON (voir §5). |

### Page de session `/s/[code]`

- **Bandeau dernier numéro** : le dernier tiré en très grand + les 4 précédents en petit.
- **Deux vues, toggle persistant** :
  - **Grille** (défaut) : tous les numéros 1–89 triés croissant, cochés en surbrillance — répond à « il est sorti le X ? » d'un coup d'œil. Section étoiles 76–89 visuellement séparée.
  - **Ordre de sortie** : liste chronologique inverse (dernier en premier).
- **Cocher** : tap sur un numéro non coché dans la grille.
- **Décocher** : tap sur un numéro coché → confirmation légère (2ᵉ tap « Retirer ? ») pour éviter le mistap, jamais de modal.
- **Nouvelle partie** : bouton (avec confirmation) → crée une session fraîche, y lie l'utilisateur, redirige. La session d'origine reçoit `superseded_by = <nouvelle session>` ; le polling des autres membres le détecte et affiche un bandeau « Nouvelle partie lancée → rejoindre » (un tap pour basculer).
- **Partage** : le code affiché en gros est lui-même le bouton — un tap copie le lien de la partie (feedback « Lien copié ✓ » en place).
- **Synchro** : polling toutes les 2 s (endpoint d'état) ; les mutations rafraîchissent immédiatement. Optimistic UI sur le tap.

## 5. API (route handlers)

| Endpoint | Méthode | Corps | Effet |
|---|---|---|---|
| `/api/me` | POST | `{ name }` | Crée l'identité, pose le cookie signé. |
| `/api/sessions` | POST | `{ fromCode? }` | Crée une session (+ marque `superseded_by` sur la session d'origine si `fromCode`). Requiert identité. |
| `/api/sessions/[code]` | GET | — | État complet : tirages (numéro, heure), membres, `supersededByCode`. Lie l'appelant s'il a une identité. Sert le polling. |
| `/api/sessions/[code]/draws` | POST | `{ number }` | Coche. Requiert identité + lien. 409 si déjà coché. |
| `/api/sessions/[code]/draws` | DELETE | `{ number }` | Décoche. Requiert identité + lien. |

Cookie : JWT signé HS256 (`SESSION_SECRET`) ou valeur signée maison, `HttpOnly`, `SameSite=Lax`, `Secure` en prod, durée 1 an.

## 6. Stack & déploiement

- **Next.js 16** (App Router, version patchée ≥ 16.1.5 — CVE RCE), TypeScript, Tailwind.
- **Prisma ORM** (choix : familiarité de l'équipe), client en singleton global lazy (pattern officiel Next.js — jamais un `new PrismaClient()` par requête).
- Schéma appliqué par `prisma db push` (POC ; pas de migrations versionnées).
- **Build `output: "standalone"`** → Dockerfile multi-stage → service dans le docker-compose existant du VPS, derrière le reverse proxy pour `bingo.ninhache.fr`.
- Base : le Postgres 15 existant du VPS, database interne **`bingo`** + user dédié (créés à la main).
- Env : `DATABASE_URL`, `SESSION_SECRET`. `.env*` jamais commité ; `.env.example` fourni.

## 7. Critères d'acceptation

- [ ] Premier arrivant : saisit un prénom, crée une partie, obtient un code en < 15 s.
- [ ] Un ami ouvre `/s/CODE` sur son tél, entre son prénom, voit la grille et peut cocher.
- [ ] Cocher un numéro le fait apparaître chez les autres en ≤ 2–3 s sans action.
- [ ] Décocher demande une confirmation légère et se propage pareil.
- [ ] La vue grille est triée croissant ; le toggle bascule sur l'ordre de sortie ; le dernier numéro est l'élément le plus visible de la page.
- [ ] Les étoiles 76–89 sont identifiables sans dépendre de la couleur seule.
- [ ] « Nouvelle partie » crée une session fraîche et les membres de l'ancienne voient le bandeau de bascule.
- [ ] Numéro hors [1,89], prénom > 30 car., double cochage : rejetés côté serveur avec des codes d'erreur propres.
- [ ] Utilisable à une main sur un écran 320 px, thème sombre, cibles ≥ 48 px.
- [ ] `docker build` passe et le conteneur tourne avec seulement `DATABASE_URL` et `SESSION_SECRET`.
