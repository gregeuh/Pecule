# Suivi de Pécule

Fiche de reprise : ce qui est fait, ce qui est en cours, ce qui vient ensuite. À lire avant de reprendre le travail, à mettre à jour à la fin.

Dernière mise à jour : 29 novembre 2026.

## Fait récemment (en ligne)

- PR 29 à 31 : calendrier et bloc des récurrences, accueil plus lisible.
- PR 32 : noms lisibles à la place des libellés bancaires (le libellé d’origine reste visible).
- PR 33 : accueil iPhone en tuiles.
- PR 34 : épargne autour du Livret A (enveloppes, virement mensuel, historique).
- PR 35 : « Pourquoi ce montant ? », récurrences en double et paiements comptés deux fois.
- PR 36 : accueil modulable (blocs repliables, déplaçables, retirables, « Mon accueil »).
- PR 37 : opérations absentes du relevé. Badges « Ajoutée par Pécule » et « Pas sur le relevé », fenêtre « Pas sur votre relevé » (Retirer ou Elle a bien eu lieu), réglage « Quand compter une récurrence ? ». La propriétaire a choisi « Quand elle apparaît sur le relevé ».
- PR 38 à 42 : nettoyage du code sans changement visible (Opérations, import, accueil, Réglages et virements, fichier principal).
- PR 43 : test de bout en bout du rapprochement réparé et lancé par la CI.
- PR 44 : cette fiche et la façon de travailler dans `AGENTS.md`.

- PR 45 : « Pécule plus lisible » (une liste d’opérations, récurrences et objectifs compacts, tuiles parlantes, boutons lisibles, `docs/DESIGN.md`).
- PR 46 : « Premium chaleureux » (maquettes « D » de https://claude.ai/artifact/7pLfkqRZoFdrv6UVZzGpub) : fond gris chaud, surfaces blanches, police de l’iPhone, accent cuivre, icônes colorées, plus de verre ni de flou ni de slogans. `app/premium.css` est chargé en dernier.
- PR 47 et 48 : barre du bas plus basse (`--dock-bottom`) et mieux fondue dans l’appli.

## En cours

- PR « Finitions » (branche `finitions-premium`) : tour complet de l’appli (toutes les pages en haut, au milieu et en bas, 13 fenêtres, iPhone clair et sombre, ordinateur). Corrigé : fenêtres du bas et barre du haut transparentes depuis le retrait du flou, textes sous 12 px, champ de recherche de marque trop petit, police du pied des Réglages. Outil de tour : refaire un script Playwright qui parcourt les pages et les fenêtres (voir la PR).

## Pas encore construit

- Réglages en listes groupées façon iPhone (maquette « D · Réglages »), anneau « J−2 » à côté du disponible, images de lancement encore aux anciennes couleurs (pêche).

## À faire ensuite (proposé, pas encore validé)

- Échelle fixe de design (règles dans `docs/DESIGN.md`) : le CSS contient 42 tailles de texte (dont 7 à 9 px, illisibles sur iPhone), une vingtaine d’arrondis et 716 couleurs écrites en dur hors de `app/theme.css`. Viser 5 ou 6 tailles et 4 arrondis.
- Skills disponibles : Design md, Mobile pwa, Vercel labs (utilisés pour « Pécule plus lisible »). La comparaison UXKIN (UI Design Review) demande de terminer sa configuration.
- Plus tard, seulement si elle le demande : passer la CSP en mode bloquant.

## Repères techniques

- Next.js 16, React 19, Better Auth, Postgres/Neon, Vercel (projet `pecule-budget`, production sur `main`).
- Le budget est un document JSON par personne, validé par `budgetSchema` (`lib/validation.ts`).
- Les échéances passées des récurrences sont enregistrées (`materialize`, ids `r:<règle>:<date>`), sauf en mode « relevé » (`settings.pastRecurrences = "statement"`, voir `lib/statement-check.ts`).
- Tests : `npm test` ; e2e lancés par la CI dans `.github/workflows/quality.yml`. Assistants e2e : `tests/e2e/ui-helpers.mjs` (`waitForWallet`, `openOperationComposer`, `chromiumOptions`).
- Navigateur local : `PECULE_E2E_CHROMIUM=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome`.
