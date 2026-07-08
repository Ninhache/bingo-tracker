# Spec — Direction artistique « Gartic Phone »

## 1. Overview

Rebranding visuel complet du Bingo Tracker : le thème « nuit indigo » utilitaire
est remplacé par une DA pop cartoon inspirée de Gartic Phone — fond en dégradé
violet profond → magenta, accents électriques (vert lime, jaune néon, rose
punchy), contours quasi-noirs épais (effet sticker/BD), formes très arrondies
(« bubble »), typographie grasse et bombée (Baloo 2), doodles SVG expressifs.
Aucun changement de comportement : mêmes écrans, mêmes flux, mêmes API.

## 2. User Value

L'app gagne une identité mémorable et chaleureuse, cohérente avec l'esprit des
soirées bingo entre amis, sans rien sacrifier des exigences du contexte
d'usage : lecture à bout de bras dans une salle sombre, taps rapides d'une
main. Les écrans de jeu restent utilitaires ; le fun visuel vit dans les
formes, les couleurs et les états hors-partie.

## 3. Detailed Design

### Palette (source unique : `src/app/globals.css`)

| Token | Valeur OKLCH | sRGB | Rôle |
|---|---|---|---|
| `--bg-from` | 0.30 0.12 295 | `#341a62` | haut du dégradé de fond, `themeColor` |
| `--bg-to` | 0.24 0.105 322 | `#34043c` | bas du dégradé (magenta sombre) |
| `--bg` | 0.27 0.12 308 | `#370b52` | repli uni (impression, forced-colors) |
| `--surface` | 0.36 0.13 300 | `#492676` | cartes, boutons neutres, inputs |
| `--raised` | 0.44 0.14 300 | `#603b93` | état actif des surfaces neutres |
| `--outline` | 0.16 0.03 300 | `#0f0a18` | contours 3px/2px + ombres dures |
| `--ink` | 0.98 0.01 300 | `#f9f7fe` | texte principal |
| `--muted` | 0.83 0.05 300 | `#ccc1e4` | texte secondaire (lavande claire) |
| `--primary` | 0.85 0.215 130 | `#9ee82e` | lime : CTA, numéros tirés, onglet actif |
| `--primary-ink` | 0.18 0.02 130 | — | texte sur lime (quasi-noir teinté) |
| `--star` | 0.89 0.168 100 | `#f5dc3e` | jaune néon : numéros étoile |
| `--star-dim` | 0.88 0.16 100 | `#f0d947` | libellés étoile sur fond violet |
| `--star-ink` | 0.18 0.02 100 | — | texte sur jaune |
| `--danger` | 0.55 0.21 350 | `#c22182` | rose punchy : confirmation de retrait |
| `--danger-ink` | 0.99 0 0 | — | texte sur rose |
| `--danger-soft` | 0.80 0.135 350 | `#fe98ca` | messages d'erreur sur fond violet |

Toutes les valeurs sont dans le gamut sRGB (vérifié par conversion OKLab→sRGB).
`--edge` (bordure fine de l'ancien thème) est supprimé au profit de `--outline`.

### Recette « bubble sticker » (source unique : `src/components/ui/bubble.ts`)

- `BUBBLE_CARD` : `rounded-2xl border-[3px] border-outline shadow-[4px_4px_0_0_var(--outline)]` — cartes statiques.
- `BUBBLE_PRESS` : `BUBBLE_CARD` + effet presse au tap (`active:translate-x/y-[2px]`, ombre réduite) — tout élément interactif.
- `BUBBLE_VARIANTS` : `primary` (lime), `neutral` (violet surface), `danger` (rose).
- Consommée par `ui/button.tsx`, `ui/input.tsx` et directement sur les `<Link>`/boutons à contenu riche. **Jamais recopiée inline.**
- Grille de numéros (89 cases, 320 px) : version allégée — `rounded-xl border-2`, ombre `2px` sur les cases tirées/armées uniquement, contour `outline/40` sur les cases vierges.

### Typographie

- **Baloo 2** (400–800, `next/font/google`, variable `--font-baloo`) : tout le texte d'interface ; titres et boutons en 700/800 pour l'effet bombé.
- **Geist Mono** conservé pour tous les chiffres denses (code de session, dernier numéro `text-7xl`, grille, ordre de sortie) : chasse fixe garantie — Baloo 2 n'a pas de garantie `tnum`, et un chiffre géant qui « saute » en largeur à chaque tirage dégraderait la lecture (PRODUCT.md : lisibilité avant esthétique).

### Doodles (`src/components/doodles/`)

| Composant | Rôle | Emplacements |
|---|---|---|
| `StarFace` | étoile cartoon à visage, `role="img"` | à côté du dernier numéro quand il est étoile (`board.tsx`) |
| `Squiggles` | gribouillis décoratifs, `aria-hidden` | derrière le `<h1>` de la home non identifiée |
| `EmptyState` (+ `LostBall` privé) | boule de bingo perplexe + message | partie introuvable / supprimée (`/s/[code]`), home sans parties |

SVG statiques (Server Components, pas de `"use client"`), couleurs via les
tokens (`var(--star)`, `var(--outline)`…). Pas de doodle dans le plateau en
cours de partie.

### Branding

- `src/app/icon.svg` : étoile doodle sur violet (hex en dur — les variables CSS ne s'appliquent pas aux favicons) ; `favicon.ico` reste en repli.
- `viewport.themeColor` : `#341a62` (= `--bg-from`).

## 4. Data Model & Logic

Pas de données applicatives. Le « modèle » est le système de tokens ci-dessus ;
la règle de contraste à appliquer à tout futur token : **texte/fond ≥ 4.5:1,
gros chiffres (≥ 24px bold) ≥ 3:1** (WCAG AA, repris de PRODUCT.md). Mesures
au 2026-07-08 (conversion OKLCH→sRGB, luminance WCAG) :

| Paire | Ratio | Exigence |
|---|---|---|
| `primary-ink` / `primary` | 12.5 | ≥ 4.5 ✓ |
| `star-ink` / `star` | 13.6 | ≥ 4.5 ✓ |
| `ink` / `surface` | 10.9 | ≥ 4.5 ✓ |
| `ink` / `raised` | 7.8 | ≥ 4.5 ✓ |
| `ink` / `bg-from` · `bg-to` | 13.5 · 16.1 | ≥ 4.5 ✓ |
| `muted` / `surface` · `bg-from` | 6.7 · 8.4 | ≥ 4.5 ✓ |
| `danger-ink` / `danger` | 5.3 | ≥ 4.5 ✓ |
| `danger-soft` / `bg-from` · `surface` | 7.2 · 5.8 | ≥ 4.5 ✓ |
| `star-dim` / `surface` | 8.1 | ≥ 4.5 ✓ |
| `star` / `surface` (chiffre 7xl) | 8.6 | ≥ 3 ✓ |
| `outline` / `primary` (contour sur lime) | 13.5 | ≥ 3 ✓ |

**Limite assumée** : `outline` / `surface` ≈ 1.7 — le contour noir est peu
contrasté sur les cartes violettes. La carte reste identifiable par son ombre
dure et sa différence de fond (comme dans le thème précédent, sans régression) ;
le contour y est un accent stylistique, pleinement lisible sur lime/jaune/rose.

## 5. Edge Cases & Error Handling

- **`prefers-reduced-motion: reduce`** : le bloc global de `globals.css` neutralise transitions/animations ; l'effet presse devient un déplacement instantané (signal d'état, pas une animation) — conforme au principe « rien ne bouge sans raison ».
- **Écran 320 px** : la grille garde `min-h-12` (48px) ; bordures 2px et gap 1.5 vérifiés visuellement.
- **Impression / forced-colors** : `background-color: var(--bg)` sous le dégradé.
- **Police indisponible** : repli `system-ui, sans-serif` (déclaré dans `body`).
- **Favicon** : navigateurs sans support `icon.svg` → `favicon.ico` par défaut.

## 6. Dependencies

- Amont : `next/font/google` (Baloo 2, Geist Mono), Tailwind v4 (`@theme inline`), Next 16 (convention `app/icon.svg`).
- Aval (consomment les tokens/recette) : `src/components/{board,home-actions,name-form}.tsx`, `src/components/ui/*`, `src/components/doodles/*`, `src/app/{page,layout}.tsx`, `src/app/s/[code]/page.tsx`.

## 7. Configuration

- Tokens : `src/app/globals.css` (`:root` + `@theme inline`) — seule source de vérité des couleurs.
- Graisses Baloo 2 chargées : 400, 500, 600, 700, 800 (`src/app/layout.tsx`).
- `viewport.themeColor` : `#341a62` — à resynchroniser si `--bg-from` change.

## 8. Acceptance Criteria

- [x] Contrastes mesurés (pas estimés) : toutes les paires du §4 ≥ AA.
- [ ] Contrôle visuel `npm run dev` : home (2 états), `/s/[code]` (4 états), vues Grille/Ordre, confirmation 2-tap, toast — y compris à 320 px et avec reduced-motion émulé.
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm run build` passent (build valide Baloo 2 + injection `icon.svg`).
- [x] Cibles tactiles ≥ 48 px inchangées (`min-h-12`/`h-12`+ partout).
- [x] Aucune modale introduite ; flux 2-tap inchangé.
- [x] PRODUCT.md mis à jour (Brand Personality, Anti-references) ; Design Principles et Accessibility intacts.
