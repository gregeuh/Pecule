# Suivi de Pécule

Fiche de reprise : ce qui est fait, ce qui est en cours, ce qui vient ensuite. À lire avant de reprendre le travail, à mettre à jour à la fin.

Dernière mise à jour : 1er janvier 2027.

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

- PR 63 : `AGENTS.md` — tutoyer la propriétaire.
- PR 64 : ménage du style (7 tailles de texte, 4 arrondis, `docs/DESIGN.md`), dates en fin de phrase, test du menu mobile dans la CI, focus rendu au bouton qui ouvre une fenêtre.

- PR 65 : nettoyage du CSS (points 3 et 4) :
  - 541 règles mortes retirées (classes absentes de tout le code), surtout dans `reference.css` et `globals.css` (≈ 52 Ko de moins). Script : une règle n’est retirée que si toutes ses classes ont disparu du code ; les sélecteurs `:is()`, `:where()`, `:has()`, `:not()` sont toujours gardés. Captures avant/après de 36 écrans identiques au pixel.
  - Couleurs : l’ancien gris-bleu (`#707d93` et voisins), les gris froids et le contour de focus lavande remplacés par `--muted`, `--surface-inset` et `--blue` (125 occurrences). Seuls changements visibles : texte d’aide de la recherche, cadenas de l’espace démo, contour au clavier. Couleurs en dur hors `theme.css` : 740 → 543 (le reste : ombres, transparences, couleurs de comptes et de logos).
  - Mode sombre balayé écran par écran : aucune surface claire non voulue (seuls restent le fond blanc des logos de commerçants et les aperçus du thème clair).

- PR 66 : recherche et rappel, maquettes A et B de https://claude.ai/artifact/L2LTEW2dQusDeKw6eS33yw :
  - A · la loupe, avant de taper : « Récentes » (5 dernières recherches qui ont mené à un résultat, ou validées), « Raccourcis » (catégories les plus utilisées du mois), « Souvent consultés » (3 éléments ouverts le plus souvent). Gardé sur l’appareil seulement (`localStorage`, `lib/search-memory.ts`).
  - B · Réglages › Rappel du soir › « Gros prélèvements » : prévenir la veille (montant à partir duquel, 100 € par défaut ; option « seulement si le compte devient juste »), dans `settings.bigDebitAlert`. Le soir, `lib/big-debit.ts` remplace le rappel habituel par « Demain : Loyer −780 € » et ce qu’il restera (ou « le compte passerait à −85 € »). Envoyé une fois par jour, même si la journée est déjà saisie (`bigDebitClaimStatement`). Le service worker affiche maintenant le titre envoyé et n’ouvre que des liens connus.
  - Tests `tests/search-memory.test.mjs`, `tests/big-debit.test.mjs`, `npm run test:e2e:recherche` (CI). L’envoi réel de la notification ne se vérifie qu’en production avec un appareil abonné.

- PR 67 : bilan de fin de mois, maquettes https://claude.ai/artifact/QeZf1BVNsrfSguvZuzQyU4 et C de https://claude.ai/artifact/L2LTEW2dQusDeKw6eS33yw :
  - Calcul `lib/month-review.ts` (`monthReview`, `reviewToOffer`) : dépensé contre le mois d’avant (mois complets), revenus, épargné (virements vers un livret et versements aux objectifs), ce qui restait la veille de la paie (ou en fin de mois), point le plus bas d’un compte courant, catégories qui ont le plus bougé (± 5 € au moins), objectifs, prélèvements fixes. Verdict « Mois réussi », « Un mois plus chargé » ou « Un mois serré » (un compte sous zéro), raconté sans reproche.
  - Un conseil : un repère mensuel pour la catégorie qui a le plus augmenté (le mois d’avant arrondi à 10 €, enregistré dans `settings.categoryLimits`), ou, après un mois serré, 30 €/mois vers le livret (ouvre la récurrence proposée).
  - Accueil : carte du 1er au 7 du mois (bloc « conseils »), « Plus tard » retenu pour ce mois sur l’appareil. Aussi « Voir le bilan de … » dans « Comprendre mes dépenses » pour un mois fini.
  - Fenêtre « Bilan » (`app/month-review-sheet.tsx`) et « Enregistrer en PDF » : impression A4 du bilan seul, avec en-tête, tableau des catégories et mention en bas (règles `@media print` dans `app/pages.css`).
  - Tests `tests/month-review.test.mjs` et `npm run test:e2e:bilan` (CI ; l’horloge du navigateur est mise au 3 du mois et le compte de démo reculé de trois mois).

- PR 68 : simulateur d’achat, maquettes https://claude.ai/artifact/PGVZZrcVcc2sW3VKzpnnwc :
  - « Est-ce que je peux me le permettre ? » : `lib/purchase-sim.ts` refait le calcul de « Ce qu’il vous reste » comme si l’achat était fait (aujourd’hui ou le jour de la paie), sans rien enregistrer : ce qui resterait, par jour, verdict (sans souci / juste / pas avant la paie) et le point le plus bas du compte (« le 8, après le loyer, … »).
  - Quand ce n’est pas « sans souci » : payer avec le livret (objectifs intacts ou non), attendre la paie, payer en 3 fois (propose une récurrence de 3 mois), en faire un objectif (4 mois). Chaque choix ouvre la fenêtre déjà remplie ; seul « Je l’achète » mène à l’enregistrement.
  - Entrées : « Et si j’achète… ? » sous « Ce qu’il vous reste » sur l’accueil, et « Simuler » à côté de « Virement » dans la fenêtre d’ajout. Fenêtre `app/purchase-sheet.tsx`, objectif prérempli (`draft` du modal « goal »).
  - Au passage : dans la fiche d’ajout et les saisies en attente, les montants préremplis s’écrivent à la française (« 24,90 », `textAmount`), ce qui vaut aussi pour « Dupliquer ». Les champs `type="number"` (solde d’un compte, objectifs) gardent le point (`inputAmount`) : ils refusent la virgule.
  - Tests `tests/purchase-sim.test.mjs`, `npm run test:e2e:simulateur` (CI).

- PR 69 : « Ça a augmenté », maquette 8 de https://claude.ai/artifact/ALcpnHSHXDR5NvgbzJuGws :
  - `lib/price-change.ts` (`priceChanges`) : pour chaque récurrence de dépense active (hors virements), les vrais paiements des 400 derniers jours (liés à la récurrence, ou avec un mot du nom à 5 jours d’une de ses dates ; jamais les dates comptées par Pécule `r:`). Si le dernier, de moins de 45 jours, diffère du montant de la récurrence d’au moins 50 centimes (entre la moitié et le double), c’est un nouveau prix. Ignoré si le montant varie tout le temps (plus de 2 montants sur les 6 paiements d’avant) ou si le paiement d’avant était déjà au nouveau prix.
  - Accueil (bloc « conseils ») : carte « Forfait mobile a augmenté » (ou « a baissé ») avec Avant, Maintenant, Sur un an, et « Ce prix tenait depuis … ». « Mettre à jour la récurrence » change le prix des prochaines dates (`acceptPriceChange`) ; « Me le rappeler dans une semaine » est gardé sur l’appareil (`pecule-price-later`) ; « Ce n’est pas le même prélèvement » ne revient plus (`dismissedChecks`, clé `price:<récurrence>:<opération>`).
  - Chaque changement de montant d’une récurrence (par la carte ou en la modifiant à la main) est gardé dans `rule.priceHistory` (nouveau champ facultatif, validé). Récurrences : « Hausses de l’année » liste les 12 derniers mois avec le coût sur un an ; un toucher ouvre la récurrence.
  - Tests `tests/price-change.test.mjs`, `npm run test:e2e:hausses` (CI).

- PR 70 : Face ID, maquettes https://claude.ai/artifact/HD8o9KFrJWSadQWphfYpWC :
  - Clés d’accès (passkeys) avec `@better-auth/passkey` 1.7.28 (version alignée sur better-auth 1.7.28). Table `<préfixe>passkey` créée au démarrage comme les autres. La clé appartient au domaine : `pecule-budget.vercel.app` en production, l’adresse de branche (`VERCEL_BRANCH_URL`) sur les aperçus. Face ID obligatoire à chaque usage (`userVerification: "required"`).
  - A Connexion : « Se connecter avec Face ID » seulement sur un appareil où Face ID a servi (`pecule-passkey-device`) ; sinon l’iPhone propose la clé au-dessus du clavier dans le champ e-mail (`autocomplete="username webauthn"`).
  - B Après une connexion par mot de passe, une seule fois par appareil (`pecule-faceid-offered`), si l’appareil a Face ID / Touch ID et que le compte n’a aucune clé : « La prochaine fois, entrez avec Face ID ? ». La clé est nommée d’après l’appareil (« iPhone · Face ID »).
  - C Réglages › Sécurité (comptes connectés seulement) : les clés (retirer, ajouter), « Redemander Face ID au retour » (désactivé par défaut, délai Toujours / 5 min / 15 min / 1 h, gardé sur l’appareil `pecule-lock`) et « Changer le mot de passe » (déconnecte les autres appareils).
  - D Verrou : au retour après le délai, « Pécule est verrouillé » cache tout (le reste de la page devient `inert`) ; « Déverrouiller avec Face ID » ou « Utiliser le mot de passe » (déconnexion).
  - Code : `lib/face-id.ts` (règles sans navigateur), `app/face-id.ts` (appareil, stockage, activation), `app/face-id-ui.tsx` (fenêtre, Réglages, verrou).
  - Tests `tests/face-id.test.mjs` ; `npm run test:e2e:face-id` avec un compte jetable et le Face ID simulé de Chrome, dans un job CI dédié `face-id` avec sa propre base Postgres (le job `interface` n’a pas de base).
  - En production : clé liée à `pecule-budget.vercel.app`, Face ID obligatoire (vérifié après la fusion).
- PR 71 : Sécurité du compte, maquettes https://claude.ai/artifact/BEuUXLkHSHnxTMXNS6V8cN :
  - 1 Montants cachés : dès que Pécule quitte l’écran (`visibilitychange`, `pagehide`), un voile flou « pécule. Montants cachés » couvre tout (`PrivacyShade`, attribut `data-away` posé sans attendre React), pour que la miniature du sélecteur d’apps ne montre aucun solde. Toujours actif.
  - 2 Réglages › Sécurité › Appareils connectés : les sessions Better Auth (`listSessions`), nommées d’après le navigateur (« Mac · Chrome », `lib/devices.ts`), « Déconnecter » une par une ou toutes les autres.
  - 3 Mon compte › Supprimer mon compte : ce qui sera effacé (chiffres du budget), « Télécharger mes données d’abord » (`/api/budget/export`), case à cocher, puis Face ID (nouvelle session fraîche) ou mot de passe. `deleteUser` de Better Auth ; `beforeDelete` efface budgets, versions, historique, clés Face ID et rappels (`deletePersonalData`). Arrivée sur `/compte-supprime`.
  - 4 Dernières connexions : table `<préfixe>sign_ins` (90 jours, sans adresse IP, ville seulement via l’en-tête Vercel `x-vercel-ip-city`), remplie par un hook `after` de Better Auth (mot de passe, Face ID, Google, création ; tentatives refusées par mot de passe). Route `/api/security/sign-ins`.
  - 5 E-mail « Nouvelle connexion » : texte sans lien ni montant, envoyé par Resend quand un appareil (même libellé) n’a jamais servi. Réglage `securityEmails` sur le compte (champ ajouté au user Better Auth). Comme « Mot de passe oublié », il ne part que si `RESEND_API_KEY` et `AUTH_EMAIL_FROM` sont configurés : ce n’est pas le cas en production pour l’instant (l’interrupteur reste caché). Même chose pour l’e-mail de confirmation de suppression.
  - 6 Mot de passe déjà piraté : hook `before` sur création, changement et réinitialisation ; seuls les 5 premiers caractères du SHA-1 partent vers api.pwnedpasswords.com. Si le service ne répond pas, le mot de passe est accepté (pas de blocage).
  - Tests `tests/account-security.test.mjs` ; `npm run test:e2e:securite` (compte jetable, base locale) dans le job CI `face-id`.
  - Après la fusion : déploiement Vercel réussi, `/compte-supprime` en ligne, `/api/security/sign-ins` refuse sans session (401), e2e en direct reglages, home et csp passent.
- PR 73 : Répéter depuis l’ajout, maquettes https://claude.ai/artifact/35N9cJEYBmjGxdd5bWFAGk :
  - Ajouter une opération : groupe « Répéter » sous le compte et la date (Non par défaut, Chaque semaine, Toutes les 4 semaines, Chaque mois, Tous les 3 mois, Chaque année, Autre… « Tous les N semaines / mois / ans », N de 1 à 52). La carte indique le rythme et la prochaine échéance. À l’enregistrement, l’opération est gardée et une récurrence part de l’échéance suivante (jamais aujourd’hui ou avant), liée à l’opération : pas de doublon. Message « Elle revient toutes les 4 semaines, prochaine le 4 janvier. ». Désactivé hors ligne.
  - Récurrences : nouveau champ facultatif `interval` (absent = 1), compris par le calcul des échéances (`occurrences`), la validation, les doublons et les montants sur un an (toutes les 4 semaines = 13 fois). Le formulaire « Récurrence » utilise le même sélecteur (`app/repeat-picker.tsx`) à la place du menu Fréquence. Libellés partagés dans `lib/rhythm.ts`.
  - La fiche d’une opération liée affiche son rythme (« Récurrence · Toutes les 4 semaines »).
  - Tests `tests/repeat.test.mjs` ; `npm run test:e2e:repeter` dans le job CI `interface`.
  - Après la fusion : déploiement Vercel réussi ; e2e en direct repeter (mode démo), reglages, home et csp passent.
- PR 75 : Recherche instantanée, maquettes https://claude.ai/artifact/U4KMBi6A7UtEoq48EkM74q :
  - Loupe : dès une lettre, « Suggestions » complète le mot tapé (libellés les plus utilisés avec leur nombre d’opérations, catégories, comptes, récurrences, objectifs ; lettres tapées en gras) et les résultats suivent à chaque lettre. Une seule lettre ne compte qu’en début de mot. `searchSuggestions` et `matchesSearch` dans `lib/global-search.ts`.
  - Opérations : la recherche couvre tous les mois par défaut (« 1 opération trouvée, depuis décembre 2026. », totaux « tous les mois ») ; le bouton au nom du mois affiché revient au mois seul. Même recherche que la loupe (accents, montants). Les dates d’une autre année montrent l’année.
  - Tests `tests/global-search.test.mjs` ; `npm run test:e2e:recherche-instantanee` dans le job CI `interface`.
  - Après la fusion : déploiement Vercel réussi ; e2e en direct recherche-instantanee (mode démo), recherche, csp et home passent.

- PR 80 : accueil resserré et couleurs « vif et chaud » (maquettes https://claude.ai/artifact/Xb7SUyJaT9DbUrEegjB7Aw) :
  - « Et si j’achète… ? » au pied de la carte « Ce qu’il vous reste » (`.home-hero-card`) ; le grand vide venait de trois blocs vides de l’accueil qui gardaient leur espacement (`.home-block:empty` est maintenant masqué aussi dans la disposition en tuiles).
  - Tuiles : un chiffre fort chacune (reste à payer, dépensé, solde), le reste en 13 px ; comptes en lignes avec une pastille de couleur ; jour de l’échéance à côté du nom. Sur iPhone, `#main-content small` passe les petits textes à 15 px : les règles des tuiles commencent donc par `#main-content`.
  - Couleurs des comptes et objectifs : Saphir `#2a5bd7`, Soleil `#f5b82e` (texte noir), Améthyste `#6b3fd4`, Émeraude `#0f7f5c`, Rubis `#c23a55`, Lagon `#087489`. Les couleurs enregistrées restent les mêmes clés ; `walletColor` (`lib/wallet-presentation.ts`) les affiche dans la nouvelle palette, y compris les teintes de la palette précédente.

- PR 78 : remise en ordre du design, partie 1 :
  - Plus de 14 px : boutons « Ajouter autre chose », « Déplacer » / « Plus tard » du mois et unités de « Répéter » à 15 px ; « prochaine le … » et « Ouverture de Pécule » à 13 px.
  - Grands montants : deux jetons dans `app/theme.css`, `--text-hero` 44 px (« Ce qu’il vous reste », accueil) et `--text-amount` 40 px (saisie, fiche, total des comptes, épargne, cartes de comptes, simulateur, renfort). Plus aucun `clamp()` ni `vw` sur une taille de texte. Montants très longs : `--text-large` (accueil) ou `--text-title` (cartes).
  - Arrondis en dur remplacés par `--radius-*` (barres fines en `--radius-pill`).
  - Garde-fou `tests/design-tokens.test.mjs` (pas de texte fluide, pas de 14 px, pas d’arrondi en px).
  - Captures : 30 des 40 captures (10 écrans × clair/sombre × 390/1440 px, horloge fixée) identiques au pixel ; seuls l’accueil, l’ajout, la fiche, Comptes et Épargne changent (grands montants).
- PR 79 : remise en ordre du design, partie 2 (couleurs) :
  - `app/globals.css` (ancienne peau gris-bleu) prend toutes ses couleurs du thème : 102 couleurs remplacées par `--ink`, `--muted`, `--blue`, `--blue-soft`, `--line`, `--card`, `--surface-inset`, `--soft-hover`, `--danger`, `--overlay`… Garde-fou dans `tests/design-tokens.test.mjs`.
  - Mode sombre corrigé : le bouton rond des encadrés « i » ouverts et le bouton « Supprimer mon compte » écrivaient en blanc sur du cuivre / rose clair ; ils utilisent `--on-action` (texte foncé en sombre).
  - Restent en dur, volontairement : ombres (43), reflets blancs translucides des segments et boutons, cochon de l’accueil, couleurs des icônes de catégories et d’objectifs, aperçus des thèmes clair/sombre dans Réglages, bouton rouge `.danger`, interrupteur iPhone, impression du bilan, et `app/reference.css`.
  - Captures : 64 captures (40 écrans de l’app + connexion, mot de passe oublié, compte supprimé, détail d’un compte, recherche, message après enregistrement ; clair et sombre ; 390 et 1440 px) identiques au pixel.

- PR 81 : retours de la vidéo « Qui copier pour designer ton app ? » (maquettes https://claude.ai/artifact/YPgmoLHGwHY62gkC6XzkEW, les quatre demandées le 14 décembre) :
  - Recherche et filtres (Airbnb) : rangée de catégories à toucher sous la recherche des Opérations (les plus utilisées du mois d’abord), nombre et total des opérations de la catégorie. La fenêtre Filtres ajoute des tuiles de catégories (plusieurs possibles), des barres des montants avec Minimum / Maximum, et son bouton dit « Voir N opérations » pendant qu’on choisit ; « Tout effacer » remplace « Réinitialiser les filtres ». Logique dans `lib/operation-filter.ts` (`OperationFilterValues` gagne `categories`, `min`, `max`).
  - Premier lancement (Duolingo) : la création du budget montre une barre de progression, Pécule qui pose une question par étape, des choix à toucher pour la date de paie, et le disponible estimé en grand à la fin. Les champs et l’enregistrement ne changent pas.
  - Accueil calme (Muji, Pentagram, Linear) : sur iPhone, « Ce qu’il vous reste » sans carte, euros en `--text-display` (60 px, nouveau jeton) et centimes en `--text-title` (`AnimatedAmount split`, `lib/split-amount.ts`) ; les quatre tuiles deviennent quatre lignes fines (Mes comptes, Encore à payer, Dépensé en …, Épargne). Les classes `home-tile-*` restent pour les tests.
  - Micro-interactions (Framer, Apple) : après « Enregistrer l’opération », le bouton passe au vert « Enregistrée » une demi-seconde, la ligne ajoutée s’allume sur l’accueil et dans Opérations, et la pastille de l’accueil dit « −4,80 € à l’instant » pendant 6 s. Rien de tout ça si les animations sont réduites.
  - Styles dans `app/inspirations.css` (chargé en dernier). Le test de design accepte maintenant les boutons d’une rangée qui défile sur le côté.

- PR 82 : « Plus simple et plus rapide », idées 1 à 3 (maquettes https://claude.ai/artifact/75uVVKg3Gpat2iHkBGATrc, go pour tout le 1er janvier) :
  - Ajouter : « Vos habitudes » en haut de la fenêtre (favoris, puis libellés notés au moins deux fois en quatre mois, `lib/habits.ts`, `app/quick-habits.tsx`). Un toucher, puis seulement le montant, déjà rempli si les trois dernières fois coûtaient pareil ; « Changer le compte, la date… » montre tous les champs. Sur iPhone, le clavier attend qu’on ait choisi. Le volet du formulaire devient « Saisie en une phrase et favoris ».
  - Reprendre : après 10 jours sans rien noter à la main (`lib/catch-up.ts`), l’accueil le dit et propose « Donner mon vrai solde » (`app/catch-up.tsx`). L’écart devient une ligne « Dépenses non notées » datée du jour, moins les gros achats dont on se souvient. Un compte alimenté par des relevés renvoie vers l’import, pour ne rien compter deux fois. « Plus tard » : une semaine, sur l’appareil.
  - Ouvrir : les derniers chiffres (copie du budget dans IndexedDB, clé `snapshot` du magasin `config`, sans changer la version de la base) s’affichent pendant que le serveur répond, avec leur date si cela dure plus de 400 ms (`app/figures-pill.tsx`). `BudgetSync.seed` les traite comme un onglet resté ouvert : une version plus récente du serveur gagne toujours. Effacés à la déconnexion et si le réglage « Ouverture » est coupé. Le verrou Face ID est décidé dès le premier affichage.
  - Corrigé au passage : ouvrir par un raccourci (`/?raccourci=depense`, widget, icône) laissait la démonstration à la place du budget ; « Simuler » passait à la ligne dans la fenêtre d’ajout.
  - Mesure (local, iPhone simulé, réseau mobile et processeur ralentis) : montant affiché en environ 1,9 s quel que soit le serveur, contre 2,2 s, 2,6 s et 3,5 s quand le budget met 0,1 s, 0,6 s et 1,5 s à répondre.
  - Tests `npm run test:e2e:habitudes`, `test:e2e:reprise` (job `interface`) et `test:e2e:ouverture` (job `face-id`, compte jetable).
  - Les idées 4 (un seul point par mois) et 5 (ajout et accueil allégés) ont chacune leur PR.

- PR 83 : « Ajout et accueil allégés » (idée 5 des mêmes maquettes) :
  - Fenêtre d’ajout : type, habitudes, montant, libellé et catégories ; tout le reste (compte, date, répétition, aperçu du solde, phrase et favoris, logo, note, « Autre chose », « Simuler un achat ») dans un seul volet « Plus d’options ». Le volet fermé dit le compte, la date et si l’opération se répète, et prévient si le compte passerait sous zéro (`OperationContextSummary`). Les champs restent montés : rien ne change à l’enregistrement ni aux brouillons.
  - Accueil : `previsions` et `saisie` ne sont plus affichés par défaut (`DEFAULT_HOME_LAYOUT.hidden`). On les retrouve en touchant « Ce qu’il vous reste » (volet « Prévisions de mes comptes ») et dans Opérations (« Ma saisie et mes favoris »), ou on les remet avec « Modifier l’accueil ». Un accueil déjà arrangé n’est pas modifié.

## En cours

- « Un seul point par mois » (idée 4 des mêmes maquettes), en attente de relecture :
  - Du 1er au 15, une seule carte « Votre point de décembre » remplace le bilan, les hausses de prix et les vérifications de l’accueil (`lib/month-point.ts`, `app/month-point.tsx`). Trois étapes : le relevé (l’import y revient tout seul), ce qui mérite un coup d’œil, le bilan en bref puis en entier.
  - « C’est fait » range le mois sur tous les appareils : clé `month:2026-12` dans `dismissedChecks`, donc pas de nouveau champ. « Me le rappeler dimanche » reste sur l’appareil (`pecule-point-later`). Après le 15 sans point fait, les hausses et vérifications reviennent sur l’accueil.
  - Les alertes urgentes (renfort, fin de période serrée, paie arrivée) restent sur l’accueil. Test : `npm run test:e2e:bilan`.

## Pas encore construit

- Raccourci iPhone pour ajouter une dépense sans ouvrir Pécule (clé personnelle révocable, recherche des libellés habituels) : maquettes https://claude.ai/artifact/SGjDkcwZkypk2d5gShDaP4, mis de côté le 8 décembre.

- Maquettes proposées le 5 décembre, pas encore choisies : https://claude.ai/artifact/L9N8Squ3v38XBazcisRvX3 (1 Mon année, 2 Budget des fêtes, 3 On me doit, 4 Grosses dépenses de l’année, 5 Budget voyage) et https://claude.ai/artifact/ALcpnHSHXDR5NvgbzJuGws (6 Arrondi, 7 Défis, 9 Tickets et garanties, 10 Dépense à deux).

## À faire ensuite (proposé, pas encore validé)

- Remise en ordre du design : choisie par la propriétaire le 11 décembre, en attente de son « go ». Mesure faite sur `main` le 11 décembre (accueil, Opérations, ajout d’une opération ; 390 et 1440 px) : le texte affiché suit déjà presque partout les 7 tailles de `app/theme.css` (12, 13, 15, 17, 20, 28, 34 px ; rien sous 12 px) et les arrondis suivent les 5 jetons `--radius-*`. Ce qui reste :
  1. Le 14 px à 6 endroits, à ramener à 13 ou 15 px : `.capture-others > button` et `.month-assist-move` / `.month-assist-later` (`app/wallet.css`), `.repeat-units span` et `.repeat-next span` (`app/pages.css`), `.launch-wait` (`app/launch.css`).
  2. Les grands montants ont 5 tailles selon l’écran (26, 35, 42, 45 et 52 px, avec des `clamp()` qui varient selon la largeur ; une vingtaine de `clamp()` dans le CSS) : passer à deux tailles fixes, une pour le montant principal de l’accueil, une pour les autres grands montants.
  3. Une vingtaine d’arrondis écrits en dur (10px, 5px, 8px, 9px, 11px, 12px, 18px, 20px, 3px, .25rem…) à remplacer par les jetons `--radius-*` (sans effet visible).
  4. Environ 250 couleurs écrites en dur dans les feuilles de l’app hors de `app/theme.css` (surtout `app/globals.css` et `app/glass.css` ; `app/reference.css`, feuille de base compilée et encore utilisée, en a 183 de plus et peut rester telle quelle) : les remplacer par les variables du thème, en vérifiant chaque écran en clair et en sombre.
  Plan proposé : une PR pour les points 1 à 3 avec captures avant/après de chaque écran touché, puis une PR pour le point 4. Pas de maquette (rien de nouveau à dessiner) : captures avant/après à la place.
- Skills disponibles : Design md, Mobile pwa, Vercel labs (utilisés pour « Pécule plus lisible »). La comparaison UXKIN (UI Design Review) demande de terminer sa configuration.
- Plus tard, seulement si elle le demande : passer la CSP en mode bloquant.

## Repères techniques

- Next.js 16, React 19, Better Auth, Postgres/Neon, Vercel (projet `pecule-budget`, production sur `main`).
- Le budget est un document JSON par personne, validé par `budgetSchema` (`lib/validation.ts`).
- Les échéances passées des récurrences sont enregistrées (`materialize`, ids `r:<règle>:<date>`), sauf en mode « relevé » (`settings.pastRecurrences = "statement"`, voir `lib/statement-check.ts`).
- Tests : `npm test` ; e2e lancés par la CI dans `.github/workflows/quality.yml`. Assistants e2e : `tests/e2e/ui-helpers.mjs` (`waitForWallet`, `openOperationComposer`, `chromiumOptions`).
- Navigateur local : `PECULE_E2E_CHROMIUM=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome`.
