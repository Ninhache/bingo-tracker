# Product

## Register

product

## Users

Le groupe d'amis des soirées bingo drag queen. L'un d'eux (souvent Neo) note les numéros annoncés par l'animatrice ; les autres suivent sur leur propre téléphone. Contexte physique : bar/salle sombre et bruyante, debout, téléphone tenu d'une main, verre dans l'autre, coups d'œil rapides entre deux tirages. Les grilles papier des joueurs sont triées par ordre croissant.

## Product Purpose

Remplacer l'app Notes partagée sur un seul téléphone. Un tracker de tirage partagé : n'importe qui dans le groupe crée une partie, partage un code, et tous suivent (et peuvent noter) les numéros sortis en quasi-temps réel sur leur propre appareil.

Succès = plus personne ne demande à l'animatrice de répéter, une erreur de saisie se corrige en un tap, et vérifier « il est sorti le 42 ? » prend moins de deux secondes grâce à la vue triée.

## Brand Personality

Pop & électrique, esprit doodle de jeu entre amis (référence : Gartic Phone).
L'app a du caractère — violets saturés, accents lime et jaune néon, contours
noirs épais, formes bubble, mascottes gribouillées — mais la personnalité vit
dans les formes et les couleurs, jamais dans le temps de réaction : lire un
numéro et cocher restent instantanés. Pendant la partie, l'écran de jeu reste
sobre ; les touches loufoques vivent hors du flux (états vides, accueil).

## Anti-references

- Animations chorégraphiées ou séquences de chargement qui retardent la
  lecture du dernier numéro ou l'action de cocher.
- Confettis/particules au tap — le bruit visuel casse le repérage en un coup d'œil.
- Dashboard SaaS surchargé (stats, cartes, KPI).
- Onboarding verbeux — on arrive, on tape un prénom, on joue.

## Design Principles

1. **Lisible à bout de bras dans le noir** — thème sombre, gros chiffres, contraste élevé.
2. **Une action = un tap** — cibles tactiles généreuses, aucune navigation imbriquée pendant la partie.
3. **L'erreur fait partie du flux** — décocher est aussi direct que cocher, jamais punitif.
4. **Le dernier numéro domine** — l'information la plus demandée est la plus visible à l'écran.
5. **Rien ne bouge sans raison** — le mouvement signale un changement d'état, c'est tout.

## Accessibility & Inclusion

- Contraste WCAG AA (≥ 4.5:1 pour le texte, ≥ 3:1 pour les gros chiffres).
- Cibles tactiles ≥ 48 px — usage debout, une main, écran potentiellement humide.
- `prefers-reduced-motion` respecté partout.
- Fonctionne dès 320 px de large, responsive jusqu'au desktop.
- Les numéros étoile (76–89) ne sont pas distingués par la couleur seule (marqueur ⭐ + couleur).
