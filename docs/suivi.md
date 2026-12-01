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

## En cours

- PR « Conseils UX animés » (branche `animations-ux`), d’après une vidéo TikTok « 10 conseils UX » ; maquettes https://claude.ai/artifact/73Du5NoPqHjTA8Ez3kKdCR :
  - A · pulsation : la confirmation « C’est enregistré » (et les autres) rebondit avec un halo ; le choix qu’on vient de toucher (réglages, thème, catégorie, montant à virer) fait un petit « pop » (`app/ux-motion.css`, marquage `data-just-chosen` posé au toucher car Safari ne donne pas le focus aux boutons).
  - B · agrandir : une page ouverte depuis la page elle-même (tuile, carte, lien) grandit depuis l’élément touché (`expandFromTap` dans `app/ux-motion.ts`, branché sur `useViewMotion(page, true)`). La barre du bas et le menu latéral changent de page sans animation (conseil 7).
  - C · l’œil : léger flou quand l’icône change, et les montants réaffichés se dévoilent de gauche à droite (`blurSwap`, `unveilAmounts`).
  - D · seuil de Doherty : avec un compte connecté, si le serveur ne répond pas en 350 ms, la fenêtre se ferme quand même, la modification est déjà affichée et l’enregistrement finit en arrière-plan (« Synchronisation… » en haut). En cas d’échec : retour à l’état précédent avec un message, ou le panneau de reprise habituel. Un enregistrement suivant attend le précédent (`pendingWrite`).
  - Tout est coupé avec « Réduire les animations ». Test `npm run test:e2e:ux-motion` (ajouté à la CI). D ne se teste qu’avec un compte connecté (pas couvert par les e2e de démo).
  - Tests réparés pour le 1er du mois (date de référence du compte de démo = aujourd’hui) : `fiche.mjs` importe en mode « historique », `bank-tools.mjs` recule la date du compte d’un jour.
- Note : `tests/e2e/mobile-navigation.mjs` (hors CI) attend encore l’ancien menu « Comptes / Plus » et échoue ; à mettre à jour un jour.

## Pas encore construit

- Maquettes 6 « D’ici la paie » et 7 « Mon épargne » (https://claude.ai/artifact/CprPhtixeQ8X4gehky9PTR).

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
