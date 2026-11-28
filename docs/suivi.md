# Suivi de Pécule

Fiche de reprise : ce qui est fait, ce qui est en cours, ce qui vient ensuite. À lire avant de reprendre le travail, à mettre à jour à la fin.

Dernière mise à jour : 28 novembre 2026.

## Fait récemment (en ligne)

- PR 29 à 31 : calendrier et bloc des récurrences, accueil plus lisible.
- PR 32 : noms lisibles à la place des libellés bancaires (le libellé d’origine reste visible).
- PR 33 : accueil iPhone en tuiles.
- PR 34 : épargne autour du Livret A (enveloppes, virement mensuel, historique).
- PR 35 : « Pourquoi ce montant ? », récurrences en double et paiements comptés deux fois.
- PR 36 : accueil modulable (blocs repliables, déplaçables, retirables, « Mon accueil »).
- PR 37 : opérations absentes du relevé. Badges « Ajoutée par Pécule » et « Pas sur le relevé », fenêtre « Pas sur votre relevé » (Retirer ou Elle a bien eu lieu), réglage « Quand compter une récurrence ? ». La propriétaire a choisi « Quand elle apparaît sur le relevé ».
- PR 38 à 42 : nettoyage du code sans changement visible (Opérations, import, accueil, Réglages et virements, fichier principal).

## En cours

- PR 43 : réparation du test de bout en bout du rapprochement du solde (`tests/e2e/bank-tools.mjs`), ajouté à la CI. Pas encore fusionnée.
- Maquettes « Pécule plus lisible », en attente de son choix : https://claude.ai/artifact/VTHj54EPecBQFeLW7pbP7i
  1. Opérations en une seule liste (date en séparateur, filtres rapides).
  2. Récurrences compactes (une ligne chacune, actions dans une fenêtre, suppression confirmée, rubrique « En pause »).
  3. Tuiles d’accueil plus parlantes (noms de comptes entiers, « Salaire attendu lundi 30 », jauges d’épargne).
  4. Objectifs d’épargne compacts (jauge ronde, bouton « Mettre de côté »).

## À faire ensuite (proposé, pas encore validé)

- Contraste des boutons orange : blanc sur `#e47a55` = 2,9:1, sous le minimum de 4,5:1. Dégradé proposé : `#c2552f` → `#a8441f`.
- Échelle fixe de design : le CSS contient 42 tailles de texte (dont 7 à 9 px, illisibles sur iPhone), une vingtaine d’arrondis et 716 couleurs écrites en dur hors de `app/theme.css`. Viser 5 ou 6 tailles et 4 arrondis.
- Skills ajoutés par la propriétaire mais absents de la session précédente : « Design md », « Mobile pwa », « Vercel labs ». À utiliser dans une nouvelle session. La comparaison UXKIN (UI Design Review) demande de terminer sa configuration.
- Plus tard, seulement si elle le demande : passer la CSP en mode bloquant.

## Repères techniques

- Next.js 16, React 19, Better Auth, Postgres/Neon, Vercel (projet `pecule-budget`, production sur `main`).
- Le budget est un document JSON par personne, validé par `budgetSchema` (`lib/validation.ts`).
- Les échéances passées des récurrences sont enregistrées (`materialize`, ids `r:<règle>:<date>`), sauf en mode « relevé » (`settings.pastRecurrences = "statement"`, voir `lib/statement-check.ts`).
- Tests : `npm test` ; e2e lancés par la CI dans `.github/workflows/quality.yml`. Assistants e2e : `tests/e2e/ui-helpers.mjs` (`waitForWallet`, `openOperationComposer`, `chromiumOptions`).
- Navigateur local : `PECULE_E2E_CHROMIUM=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome`.
