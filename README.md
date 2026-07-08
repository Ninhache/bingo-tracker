# Bingo Tracker

Tracker de tirage partagé pour les soirées bingo : une personne note les numéros
annoncés (classiques **1–75**, étoiles **76–89**), tout le groupe suit en
quasi-temps réel sur son propre téléphone.

Specs : [`docs/specs/bingo-tracker.md`](docs/specs/bingo-tracker.md) ·
Contexte produit : [`PRODUCT.md`](PRODUCT.md)

## Fonctionnement

- **Identité légère** : un prénom, un cookie signé (1 an). Pas de compte, pas de
  mot de passe — perdre le cookie = repartir avec une nouvelle identité.
- **Partie** : identifiée par un code à 6 caractères non devinable. Ouvrir
  `/s/CODE` te lie à la partie ; **toute personne liée peut cocher/décocher**
  (le code fait office de secret d'édition).
- **Deux vues** : grille triée croissante (« il est sorti le 42 ? ») et ordre
  de sortie (dernier en premier). Synchro par polling toutes les 2 s.
- **Nouvelle partie** : crée une session fraîche avec un nouveau code ; les
  membres de l'ancienne voient un bandeau pour basculer en un tap.

## Stack

Next.js 16 (App Router, standalone) · TypeScript · Tailwind v4 ·
Prisma 7 (`@prisma/adapter-pg`) · PostgreSQL 15.

## Dev local

```bash
# 1. Une base Postgres jetable (ou n'importe quelle base existante)
docker run -d --name bingo-dev-pg \
  -e POSTGRES_USER=bingo -e POSTGRES_PASSWORD=bingo -e POSTGRES_DB=bingo \
  -p 127.0.0.1:5544:5432 postgres:15

# 2. Config
cp .env.example .env   # adapter DATABASE_URL et SESSION_SECRET

# 3. Schéma + client Prisma
npm ci
npx prisma db push

# 4. Go
npm run dev
```

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Connexion Postgres (user dédié, database `bingo`) |
| `SESSION_SECRET` | Signature des cookies d'identité — ≥ 32 caractères, `openssl rand -base64 48` |

Aucun fichier `.env*` n'est commité (seul `.env.example` l'est).

## Self-host (Docker)

### 1. Base de données

Une database et un user dédiés dans n'importe quel PostgreSQL ≥ 15 :

```sql
CREATE USER bingo WITH PASSWORD '<MOT_DE_PASSE_FORT>';
CREATE DATABASE bingo OWNER bingo;
```

### 2. Service Docker

```yaml
services:
  bingo:
    build: /chemin/vers/ce/repo
    restart: unless-stopped
    environment:
      DATABASE_URL: postgresql://bingo:<MOT_DE_PASSE_FORT>@<HOTE_POSTGRES>:5432/bingo
      SESSION_SECRET: <openssl rand -base64 48>
    ports:
      - '127.0.0.1:3001:3000'   # exposé en local uniquement, derrière un reverse proxy
```

### 3. Appliquer le schéma

Depuis le clone (une fois, et à chaque évolution du schéma) :

```bash
npm ci
DATABASE_URL="postgresql://bingo:<MOT_DE_PASSE_FORT>@<HOTE>:<PORT>/bingo" npx prisma db push
```

### 4. Build & run

```bash
docker compose up -d --build bingo
```

### 5. Reverse proxy

Servir en HTTPS derrière le reverse proxy de votre choix, pointé sur le port
publié. Deux en-têtes indispensables : `X-Forwarded-For` (le rate-limiting de
l'app en dépend) et `X-Forwarded-Proto`.

## Sécurité — ce qui est couvert (et assumé)

- Codes de session CSPRNG sur alphabet non ambigu (~890 M de combinaisons),
  résolutions échouées rate-limitées (20/min/IP) → énumération impraticable.
- Toute mutation revérifiée côté serveur : cookie signé (HS256) + lien à la
  session. Rate-limiting sur création d'identité, de session et tirages.
- Bornes dures : numéro ∈ [1, 89], prénom ≤ 30 caractères, ≤ 89 tirages par
  session (contrainte d'unicité en base).
- **Assumé (POC)** : le site est public — n'importe qui peut se donner un
  prénom et créer des parties ; quiconque a un code peut éditer la partie
  correspondante. Aucune donnée sensible n'est stockée.
