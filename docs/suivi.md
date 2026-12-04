# Suivi de Pécule

Fiche de reprise : ce qui est fait, ce qui est en cours, ce qui vient ensuite. À lire avant de reprendre le travail, à mettre à jour à la fin.

Dernière mise à jour : 1er décembre 2026.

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

- PR 49 : finitions après un tour complet (fenêtres et barre du haut opaques, rien sous 12 px).

- PR 50 : Réglages en listes groupées façon iPhone (`app/settings-list.tsx`, `app/settings.css`, sous-pages `SettingsView`), tout s’enregistre seul. Test `npm run test:e2e:reglages`.

- PR 51 puis 52 : sur iPhone, « pécule. » se comporte comme l’en-tête de l’accueil sur toutes les pages (pas de bande, part avec la page).

- PR 53 : mode sombre en vrai noir (une vieille règle de `app/reference.css` peignait tout en bleu marine quand l’iPhone était en sombre).

- PR 54 : écran de démarrage « pécule. » seul (maquette B) et icône en cuivre uni.

- PR 55 : barre fine jusqu’à la paie sous « Ce qu’il vous reste » (`lib/pay-period.ts`).

- PR 56 : tour complet n° 2 (Rappel du soir, badge 12 px, survol limité aux souris).

- PR 57 : saisie d’une opération (catégories en icônes à toucher) et fiche de détail à lire (`app/operation-summary.tsx`, `app/operations.css`).

- PR 58 : Équilibre 50/30/20 et Comptes façon iPhone (`app/pages.css`).

- PR 59 : renfort depuis l’épargne (`lib/savings-bridge.ts`, carte « Combler avec votre livret ? », fenêtre « Combler le mois », proposition de remettre l’argent à la paie suivante). Test `npm run test:e2e:renfort`.

- PR 60 : Opérations plus calmes (Entré/Sorti, onglets Tout · Dépenses · À venir, total par jour) et fiche (« Vient de votre relevé » / « Vérifiée sur le relevé », « Toujours classer … ? »). Test `npm run test:e2e:fiche`.

- PR 61 : conseils UX animés partout (pulsation des confirmations et des choix, pages qui grandissent depuis la carte touchée, œil flouté et montants dévoilés, fenêtre qui se ferme tout de suite si le serveur tarde). Test `npm run test:e2e:ux-motion`.

- PR 62 : « D’ici la paie » en tête des Récurrences et « Mon épargne » en cartes à anneau avec phrase de prévision.

## En cours

- PR « Recherche et rappel » (branche `recherche-rappel`), maquettes A et B de https://claude.ai/artifact/L2LTEW2dQusDeKw6eS33yw :
  - A · la loupe, avant de taper : « Récentes » (5 dernières recherches qui ont mené à un résultat, ou validées), « Raccourcis » (catégories les plus utilisées du mois), « Souvent consultés » (3 éléments ouverts le plus souvent). Gardé sur l’appareil seulement (`localStorage`, `lib/search-memory.ts`).
  - B · Réglages › Rappel du soir › « Gros prélèvements » : prévenir la veille (montant à partir duquel, 100 € par défaut ; option « seulement si le compte devient juste »), dans `settings.bigDebitAlert`. Le soir, `lib/big-debit.ts` remplace le rappel habituel par « Demain : Loyer −780 € » et ce qu’il restera (ou « le compte passerait à −85 € »). Envoyé une fois par jour, même si la journée est déjà saisie (`bigDebitClaimStatement`). Le service worker affiche maintenant le titre envoyé et n’ouvre que des liens connus.
  - Tests `tests/search-memory.test.mjs`, `tests/big-debit.test.mjs`, `npm run test:e2e:recherche` (CI). L’envoi réel de la notification ne se vérifie qu’en production avec un appareil abonné.
  - Maquette C (bilan en PDF) : à faire avec le bilan de fin de mois (https://claude.ai/artifact/QeZf1BVNsrfSguvZuzQyU4).

- PR « Ménage du style » (branche `menage-style`) :
  - Échelle fixe dans `app/theme.css` : 7 tailles de texte (`--text-*`) et 4 arrondis (`--radius-*`) plus la pastille. Toutes les feuilles de style ont été converties par script (1 260 tailles, 388 arrondis) ; seuls les très grands montants gardent leur taille. Effet visible : sur iPhone, le texte courant passe de 16 à 17 px et les petits textes de 14 à 15 px (pages un peu plus longues). Règles dans `docs/DESIGN.md`.
  - Couleurs écrites en dur : pas touchées (surtout des ombres et transparences des anciennes couches, `reference.css` et `globals.css` compilés) ; à faire un jour, à la main, en vérifiant le mode sombre.
  - Petits défauts : « depuis le 1 déc.. » → `longDate` (« 1 décembre ») en fin de phrase (4 endroits). Le salaire de démo reste en fin de mois (comme beaucoup de vrais salaires ; « D’ici la paie » en dépend).
  - `tests/e2e/mobile-navigation.mjs` mis à jour (barre Accueil · Opérations · Budget · Épargne, accueil en tuiles) et ajouté à la CI (`npm run test:e2e:mobile`). Il a trouvé un vrai défaut corrigé : après la fermeture d’une fenêtre, le focus clavier revenait sur la page au lieu du bouton qui l’avait ouverte (le bouton est maintenant retenu dès `open()`).

## Pas encore construit

- Rien en attente : demander à la propriétaire ce qu’elle veut ensuite.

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
