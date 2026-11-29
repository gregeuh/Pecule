---
version: "1.0"
colors:
  background: "#f4f2ee"
  surface: "#ffffff"
  ink: "#1d1b19"
  muted: "#655f59"
  primary: "#9a5126"
  text-accent: "#9a5126"
typography:
  body:
    fontFamily: '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
rounded:
  card: "16px"
omitted:
  - section: spacing
    reason: app/wallet.css owns the runtime spacing tokens.
  - section: components
    reason: Canonical owners are mapped in docs/design-system.md and UX-CONTRACT.md.
---

## Overview
Pécule est un budget personnel en français, principalement utilisé dans la PWA iPhone. La direction Wallet approuvée conserve des couleurs franches, une information dense et une profondeur réservée aux comptes et aperçus. La référence courante est [docs/design-system.md](docs/design-system.md). Les décisions datées plus bas constituent l’historique ; une ancienne palette n’a pas priorité sur cette référence.

La passe « suivi et saisie iPhone » du 10 novembre conserve cette direction. L’état de rapprochement utilise une ligne sobre avec icône et texte, jamais une promesse de synchronisation bancaire. Les habitudes occupent une liste compacte sous le libellé ; la saisie en phrase reste repliée. Les actions préremplissent le formulaire canonique et demandent toujours son enregistrement. Le zoom et les gestes à plusieurs doigts restent prioritaires sur les gestes applicatifs.

Les prévisions par compte, le bilan et les associations d’import prolongent les écrans existants : champs natifs, listes séparées par des lignes, montants tabulaires et aucune nouvelle palette. Le bilan reste dans l’analyse des dépenses ; les prévisions précèdent les autres détails de l’onglet Prévisions. L’import distingue une nouvelle écriture d’une association, avec confirmation et soldes avant/après.

## Colors
`app/theme.css` possède la palette et les rôles typographiques ; `app/wallet.css` possède les surfaces et leur géométrie ; `app/wallet-depth.css` leur matière. Fond clair #f2f3f7, surface blanche, texte #15171d. Fond sombre #090909, surface #171717, panneau #202020, champ #121212, texte #f5f5f5. Action cobalt #245af3, texte blanc ; accent textuel clair #1d4dd5 pour le contraste, sombre #8caaff. Or et violet identifient les autres comptes. Les signaux financiers restent possédés par `budget-signal.css`. Les couleurs personnalisées et leur matière utilisent `lib/wallet-presentation.ts`, sans réécriture des comptes.

## Typography
DM Sans pour le texte et Inter pour les titres et montants, auto-hébergées. Manrope reste réservé à la marque et au lancement. Titres 500, montants et libellés 450, actions 500, textes secondaires 400 ; les rôles sont définis dans `theme.css`. Titres de page 26 px, titres de cartes 18 px, chiffres tabulaires et champs de 16 px minimum sur téléphone. Libellés longs repliables, aucun montant important tronqué.

## Layout
Sept pages : accueil, opérations, récurrences, comptes, épargne, équilibre et réglages. Accueil en deux colonnes quand son conteneur dispose d’au moins 720 px après la barre latérale et les marges ; sinon comptes et activité se suivent sur une colonne. La pile Wallet et le dock restent propres au mode téléphone sous 760 px. Le document défile naturellement. Formulaires et import gardent leurs propriétaires canoniques de panneau, de validation et de scroll.

## Elevation & Depth
Trois plans : fond ; lecture sans ombre décorative ; interactions élevées. Seuls comptes Wallet, maintien, menus et aperçus utilisent les ombres `--depth-*`. Les aperçus reculent légèrement le fond inerte. Les animations réduites retirent le mouvement et le flou ; le masquage est immédiat.

## Shapes
Surface de lecture 16 px, contrôles 12 px, Wallet 19 px, panneaux 24 px. `--surface-padding` : 22 px ordinateur, 20 px téléphone. Boutons principaux 48 px, cibles compactes 44 px. Les autres variantes sont documentées dans la référence courante.

## Components
Propriété modèle B : `app/theme.css` → variables CSS consommées par les composants → DESIGN.md et `docs/design-system.md` comme miroir de la décision validée. Les exceptions métier gardent leurs propriétaires (`budget-signal.css`, couleurs de comptes et logos). Ne pas réintroduire de palette globale dans une feuille de fonctionnalité.

Réutiliser les propriétaires de `docs/design-system.md` et les parcours de `UX-CONTRACT.md`. Logo/catégorie 36 px, image 26 px sans déformation ; repli sur une catégorie en cas d’erreur. Contrôles natifs de date et de sélection, erreurs liées aux champs, boutons stables pendant la sauvegarde et confirmation des suppressions existante.

## Do's and Don'ts
Préserver gestes, données et calculs. Ne pas ajouter de nouvelles palettes, d’ombres à toutes les lignes, de bibliothèque de mouvement ou de moteur de dialogue équivalent. Ne jamais retarder le masquage des montants ou progressions par une animation. Les captures de référence et la procédure iPhone sont dans `docs/design-reference/` et `docs/design-final-review.md`.

# Historique des décisions

## Réconciliation de la référence

Les valeurs du 23 octobre ont été remplacées par les couleurs et polices observées le 26 octobre sur le site demandé. Le tableau de bord est reproduit avec ses classes clarte-*. Les calculs et opérations CRUD conservent la base Git, et la répartition 50/30/20 suit les règles publiquement livrées par le site de référence. Le montant de la carte d’objectif est corrigé pour porter uniquement sur cet objectif.

## Import bancaire
Le parcours réutilise les champs, listes de diagnostic, boutons et récapitulatifs de l’application. app/bank-import.tsx possède le parcours ; les classes bank-import-* dans app/bank-import.css adaptent la grille de colonnes et le récapitulatif sans modifier les autres écrans. La sélection et les données du relevé restent en mémoire, jamais dans l’URL ni dans le stockage local.

La case « Conserver les colonnes supplémentaires dans les notes » et la divulgation native « Données reprises » rendent les données supplémentaires inspectables avant confirmation. Les valeurs restent du texte, avec retours à la ligne et repli des longues références ; les styles héritent des variables existantes sans nouvelle palette.

## Signal du disponible

Après retour utilisateur, le grand fond rouge/orange/vert est remplacé par la surface neutre `--card` des autres cartes. Le code couleur est limité au montant disponible et à un petit libellé avec icône, placé à côté du titre. Aucun badge encadré ni paragraphe d’alerte n’alourdit la carte. Les seuils financiers restent identiques.

`app/budget-signal.css` possède les couleurs de texte : `colors.budget-negative` → `--budget-negative-ink`, `colors.budget-attention` → `--budget-attention-ink`, `colors.budget-comfort` → `--budget-comfort-ink`. Les valeurs claires sont `#aa394e`, `#984b00` et `#21634e`. En thème sombre, les textes deviennent `#ff9cae`, `#ffdcac` et `#8addb4` sur la surface `--card`. Les contrastes sont vérifiés sur les surfaces réelles. Les autres textes, soldes de la formule et montants par jour gardent les couleurs neutres du produit.

Le libellé reste visible sans couleur et expose son explication par son nom accessible et son titre. Les couleurs forcées utilisent Canvas/CanvasText. Les montants masqués, les erreurs de chargement et les budgets sans compte courant/espèces n’exposent aucun signal financier ; le fond de la carte reste neutre dans tous les cas.

## Récupération et imports

Les reprises de brouillon, la liste des imports et la comparaison de versions utilisent les cartes neutres, les champs natifs et les confirmations existantes. Aucune grande surface de couleur n’est ajoutée. La comparaison traduit les champs financiers en français et conserve les deux versions visibles avant le choix. Les nouvelles pages de récupération de compte reprennent la carte d’authentification existante.

## Assistance budgétaire

Les analyses restent repliées par défaut dans Opérations pour préserver la densité de la page. Les barres utilisent la couleur primaire existante, sans nouvelle palette. Les propositions de récurrences reprennent les cartes neutres et les boutons secondaires. Les alertes de catégories occupent une ligne discrète sous le disponible ; aucun aplat rouge/orange/vert ne revient. Les réglages de seuil et les règles mémorisées réutilisent les cartes de réglages existantes.

## Vérification des données bancaires

Les trois parcours se trouvent dans les écrans existants : comptes pour le rapprochement, opérations pour la sélection et les virements. Les panneaux réutilisent le dialogue large et les champs natifs. app/bank-tools.css est chargé après les styles de référence et possède les listes bornées, cases à cocher, récapitulatifs neutres et actions de ces parcours. Les sélections de page et de tous les résultats sont distinctes. Les avertissements sont textuels et reprennent les composants existants ; aucun nouvel aplat de couleur ne concurrence le montant disponible. Les montants restent masqués dans les listes et récapitulatifs lorsque le mode de confidentialité est actif ; les champs de saisie restent visibles pendant leur édition explicite.


## Palette Atelier — décision du 27 octobre 2026

L’utilisateur a validé les couleurs de la deuxième proposition : vert profond, abricot et lavande. Cette livraison adopte uniquement la palette, sans réorganiser les écrans ni changer les calculs. Le sombre utilise un fond noir neutre et des surfaces charbon, sans bleu marine. La carte du disponible reste neutre pour chaque état financier.

Propriété modèle B : `app/atelier.css` → variables sémantiques existantes → composants partagés ; le présent document reflète les valeurs acceptées. L’alias historique `--blue` est conservé pour les consommateurs existants, mais porte maintenant l’accent vert profond. La projection SVG utilise également --blue, --line, --muted et --card pour sa courbe, son quadrillage et son point sélectionné. Les couleurs personnelles des comptes et des objectifs stockées dans les budgets sont préservées ; les icônes et les pistes adaptent leur surface au thème via `--item-color`. Les icônes de catégories et d’actions utilisent `--category-color` et `--category-background`, jamais un fond clair imposé en sombre.

| Rôle | Clair | Sombre | Consommateurs |
|---|---|---|---|
| colors.background → --bg | #f7f5f1 | #0d0e0e | document, dialogues |
| colors.surface → --card | #ffffff | #1a1d1c | cartes, champs, menus |
| colors.ink → --ink | #252c2b | #f2f3ef | texte principal |
| colors.muted → --muted | #626965 | #b7bdb7 | labels et descriptions |
| colors.primary → --blue | #235746 | #a4d9be | liens, navigation, focus |
| --action-bg / --on-action | #235746 / #ffffff | #a4d9be / #173b2d | boutons et ajout flottant |
| colors.apricot → --apricot-surface | #f5c39e | #3d2b21 | prévision et échéances |
| --apricot-ink / --apricot-muted | #57341f / #70492e | #ffd7b8 / #dfb99e | texte des échéances |
| colors.lavender → --lavender-surface | #e2d6f5 | #30263f | objectif et introduction épargne |
| --lavender-ink / --lavender-muted | #46345e / #635176 | #ecddff / #cbb7df | texte des objectifs |

L’abricot des échéances ne signifie pas une alerte. Les tons rouge/orange/vert du disponible restent exclusivement ceux de `app/budget-signal.css`. Les montants masqués et les trois états gardent le même fond neutre. Les couleurs forcées suivent Canvas/CanvasText. Le thème automatique est résolu avant peinture par next-themes et suit les changements de préférence système. La navigation mobile conserve sa géométrie flottante, avec un onglet actif teinté et une ombre sobre adaptée au thème.

## Navigation et accueil mobiles — 27 octobre 2026

`app/mobile-navigation.css`, chargé après Atelier, possède la structure mobile à 760 px et moins. Quatre destinations sur une seule ligne : Accueil, Opérations, Comptes, Plus. Le bouton d’ajout circulaire est distinct du groupe de navigation. Plus ouvre le dialogue canonique de BudgetApp : récurrences, épargne, répartition et réglages ; il conserve l’indication de destination courante. Les surfaces et le focus utilisent exclusivement les tokens Atelier, dans les deux thèmes.

Sur mobile, le disponible, le budget quotidien et l’horizon précèdent « Comprendre mon disponible », qui ouvre le détail existant. La formule reste visible sur ordinateur. Depuis le raffinement du 30 octobre, l’accueil mobile montre les soldes de chaque compte, alertes éventuelles, prochaine échéance et trois dernières opérations ; disponible prévisionnel, objectif, répartition, projection et calendrier se trouvent dans « Votre budget en détail », replié initialement. Le document garde son défilement naturel et un espace inférieur réserve le dock et les zones sûres. La navigation ordinateur conserve sa disposition.


Le dock mobile est possédé par `app/mobile-dock.tsx` : défilement descendant au-delà de 80 px et 24 px de mouvement → format compact ; remontée de 12 px → format complet ; retour dans les 32 premiers pixels → complet. Le petit seuil évite les oscillations et la position est bornée aux limites du document pour ignorer le rebond élastique. L’écoute est passive et regroupée par requestAnimationFrame. Les icônes et le bouton d’ajout restent touchables (au moins 44 px) ; les noms accessibles restent présents. Le focus clavier et un dialogue ouvert imposent le format complet. L’animation de 220 ms se limite à la navigation fixe, sans déplacer le contenu ; elle est désactivée en réduction des animations. Le format ordinateur reste inchangé.

## Icônes personnalisées par lien

Le sélecteur partagé `app/merchant-fields.tsx` conserve le catalogue et ajoute un lien d’image HTTPS appliqué explicitement, un aperçu et un retrait. Les champs et actions utilisent les primitives et tokens Atelier, avec repli des textes sur mobile. `MerchantIcon` donne priorité au lien manuel, sans changer l’identité de marque ni la catégorie ; une image inaccessible revient à l’icône de catégorie. Le navigateur charge l’image avec referrerPolicy=no-referrer, sans proxy serveur ni incorporation HTML. L’aperçu annonce chargement, réussite ou échec. Le lien est porté par `customIconUrl` sur les opérations et récurrences ; il est conservé dans les budgets et sauvegardes JSON.

## Calibrage mobile — 28 octobre 2026

`app/mobile-forms.css`, chargé après la structure mobile, possède les dimensions communes des contrôles jusqu’à 760 px. Les champs et filtres utilisent une police de 16 px et une hauteur de 48 px, les actions tactiles au moins 44 px. À 480 px et moins, les formulaires classiques passent sur une colonne pour garder les valeurs des dates et des listes lisibles. Les cases natives mesurent 20 px et n’héritent plus du remplissage d’un champ texte ; leurs labels donnent une zone tactile plus grande. Les couleurs sont des boutons radio sous des pastilles de 44 px. La sélection d’une opération passe par un label tactile sans changer son état ni son nom accessible.

Les actions d’Opérations forment une grille régulière 2 × 2 ; l’export possède un libellé visible. Filtres et recherche ont des dimensions communes, la pagination conserve deux actions égales sous le compteur. Les résumés financiers utilisent des lignes compactes label/montant, et les libellés et montants longs peuvent se replier sans perdre leur valeur. Les dialogues restent dans la hauteur dynamique de l’écran et conservent leur en-tête accessible pendant le défilement. Ces ajustements ne changent ni les calculs ni la palette Atelier ni la navigation adaptative.


Le cadre mobile borne explicitement html/body et les enveloppes de page à la largeur disponible. `overflow-x: clip` et `overscroll-behavior-x: none` empêchent le débordement et le rebond latéral du document ; les dialogues gardent leur défilement vertical avec une retenue horizontale indépendante. Aucun blocage du zoom ni du défilement vertical, aucune hauteur fixe du document ni nouvelle interception des gestes. Les tests contrôlent aussi les limites réelles des champs, boutons et cartes pour ne pas masquer un élément qui dépasserait simplement derrière le cadre.


La retenue horizontale s’applique aussi aux appareils tactiles en paysage large. Les champs y conservent une police de 16 px pour éviter le zoom automatique à la prise de focus. L’animation partagée des toasts conserve explicitement translateX(-50%) dans chaque image-clé ; l’ancienne animation verticale pouvait remplacer cette translation et dépasser temporairement le bord droit. `tests/e2e/mobile-viewport.mjs` mesure les limites du message à chaque frame de son apparition avec les animations actives, en portrait, paysage et sur ordinateur. Les contrôles WebKit portent sur son moteur de rendu, pas sur un iPhone physique ni son conteneur PWA.


## Défilement de la saisie d’opération — 28 octobre 2026

Retour utilisateur sur le titre fixe « Ajouter une opération » : la variante canonique `.operation-modal` laisse son en-tête défiler naturellement sur mobile, sans animation de masquage ni espace réservé au titre. Le titre et la croix reviennent en remontant. « Annuler » en bas du formulaire permet de quitter pendant la saisie sans revenir tout en haut. Les autres dialogues conservent leur comportement existant ; la variante reste possédée par le dialogue de BudgetApp et mobile-forms.css.

## Animations et confirmations — 28 octobre 2026

La confirmation de sauvegarde est le moment expressif : une illustration Lottie originale de Pécule trace une coche avec trois accents Atelier abricot/lavande, une seule fois en 800 ms. `app/confirmation-art.tsx` utilise le lecteur officiel LottieFiles, chargé à la demande, son WASM auto-hébergé et un canevas borné à 48 px. Le texte du message reste immédiat, accompagné d’une coche SVG de secours. Aucun appel à un service d’illustrations, aucune donnée budgétaire transmise. Les couleurs de la coche héritent du message ; les accents reprennent les valeurs Atelier acceptées.

`app/motion.css` possède les durées communes : pression 120 ms, arrivée 260 ms avec décélération ; dock 280 ms. Les fenêtres apparaissent depuis le bas sur mobile, plus discrètement sur ordinateur, sans retarder le focus ni la fermeture. Le titre de saisie continue de défiler naturellement. Les pages ne cachent pas leurs cartes derrière une animation de chargement. En réduction des animations, les déplacements et le lecteur Lottie sont supprimés au profit de la coche et du texte immédiats. Le lecteur s’arrête hors écran/en arrière-plan et ne boucle pas.

Le portefeuille Lottie accueille une liste d’opérations encore vide ; il se joue une fois, sans boucle. La courbe se dessine à l’ouverture de la projection, et les barres d’objectif accompagnent les mises à jour. Le franchissement d’un objectif ajoute une félicitation à la confirmation de sauvegarde.

## Signature « Les petits pas » — 28 octobre 2026

La demande suivante approfondit l’identité animée : le portefeuille vert à monogramme p et la pièce abricot deviennent les éléments communs d’une famille originale de scènes Lottie. L’opération range une pièce ; la récurrence décrit un cycle ; le relevé classe ses pages ; l’épargne construit une réserve ; les préférences déplacent leurs curseurs. Le franchissement explicite d’un objectif fait apparaître un emblème de projet et trois accents. Une seule lecture de 1,3 à 2 s, sans délai imposé à l’action. La version précédente à coche générique est remplacée.

Le canevas de confirmation mesure 72 px, 88 px pour un objectif atteint ; la scène d’accueil vide reste à 80 px. `BudgetNotice` possède le titre d’état et le message existant, lisibles indépendamment de l’illustration. Les couleurs fixes des dessins dérivent de la palette Atelier : vert #235746, reflet #34765e, tranche #173b2d, menthe #a4d9be, pièce #f5c39e et tranche #c68a5b, lavande #e2d6f5 et tranche #806a9f, papier #fffaf1. Elles restent identiques sur les surfaces de notification claire et sombre ; les textes héritent des tokens de thème. Le générateur déterministe `scripts/generate-signature-animations.py` possède les dessins, les JSON versionnés sont les ressources exécutées. Aucun nouveau moteur d’animation ni bibliothèque supplémentaire.

L’illustration reprend après un passage en arrière-plan seulement si elle n’est pas terminée. Les changements rapides de préférence invalident le chargement précédent ; aucune seconde instance du lecteur ne peut remplacer l’instance courante. Réduction des animations et couleurs forcées utilisent directement le symbole statique associé à l’action.

## Signature au fil des parcours — 28 octobre 2026

Les six prolongements validés par l’utilisateur s’appuient sur les composants partagés `app/signature-interactions.tsx`, `app/import-journey.tsx` et `app/signature-interactions.css`. Le bouton d’ajout porte le portefeuille à monogramme ; son rabat s’ouvre dans le menu, les six choix arrivent avec un décalage total plafonné à 100 ms. La fermeture et le focus restent immédiats.

Les objectifs possèdent une silhouette de valise (voyage/soleil), maison, bouclier ou étoile, dont le tracé suit le pourcentage réel borné à 0–100. La silhouette de fond rend le projet reconnaissable à 0 %. Le dessin est décoratif ; la progression chiffrée et la barre accessible restent canoniques. Les cartes et l’accueil partagent ce dessin, sans modifier les montants.

L’import présente un relevé qui rejoint son carnet entre Choisir, Lire, Vérifier et Enregistrer. FileReader fournit les octets réellement lus ; seule cette phase possède un pourcentage. Analyse et sauvegarde restent des phases sans pourcentage inventé. La sélection, les doublons, la vérification et la confirmation gardent leur comportement. Une lecture abandonnée est annulée et ses réponses tardives ignorées.

Le volet de confidentialité accompagne le remplacement immédiat des montants par les points ; sa fermeture ne retarde jamais le masquage. Le repère de navigation partagé suit la destination active sur ordinateur et mobile, avec recalcul au changement de taille et au rétrécissement du dock. Les noms, états courants et cibles tactiles sont conservés.

Lorsqu’une occurrence liée à une récurrence est effectivement sauvegardée, la confirmation montre sa date tamponnée puis la prochaine date prévue. Le calendrier lit le planning existant et respecte pauses, exclusions et fins de série ; aucune échéance n’est créée par l’animation. Le texte conserve les dates en dehors du dessin. Réduction des animations : changements d’état immédiats, tracés d’objectifs et calendrier fixes, aucun défilement animé. Les couleurs des scènes reprennent les variables --signature-green / --signature-mint / --signature-apricot / --signature-paper de la palette déjà validée.

## Continuité des menus — 28 octobre 2026

`app/use-modal-motion.ts` possède les entrées (300 ms), les changements de contenu (300 ms) et les sorties (170 ms) du dialogue canonique. Le panneau et son fond gardent leur identité DOM entre menu et formulaire ; aucun fond ne clignote et le formulaire reste utilisable. Le changement de taille anime uniquement les dimensions de ce panneau isolé, borné au viewport, avec un déplacement de continuité sur ordinateur. La nouvelle rubrique arrive sans étirer ses textes. Une nouvelle demande interrompt la précédente ; les animations annulées n’exécutent pas une ancienne fermeture.

`app/animated-details.tsx` conserve les éléments details/summary natifs, leur contenu direct et leur clavier. Il accompagne le dépliage (260 ms) et le repli (170 ms), y compris une inversion en cours de mouvement, puis rétablit la hauteur naturelle et le débordement d’origine. Catalogue, analyses, projection, réglages de répartition et détails bancaires partagent ce comportement. La réduction des animations applique directement l’état final, y compris si la préférence change pendant un mouvement.

`app/menu-motion.css` retire les anciennes animations CSS du dialogue pour éviter leur superposition avec ce propriétaire. Le focus reste piégé pendant la sortie, revient au déclencheur initial après une fermeture, et rejoint le titre de la destination choisie depuis Plus. Les boutons visibles seulement sur mobile ou dans une divulgation repliée sont exclus du parcours Tab lorsqu’ils sont cachés. Le verrou de fermeture refuse une nouvelle sauvegarde pendant la sortie, sans modifier les règles financières.

## Ajout depuis le menu flottant — 28 octobre 2026

À la demande utilisateur, les boutons « Ajouter une opération » des en-têtes ordinateur sont supprimés : le menu flottant portefeuille/+ est l’entrée globale. Les actions propres aux pages, dont « Nouvelle opération » dans Opérations et les états vides, restent disponibles.

## Fermeture des panneaux sur iPhone — 28 octobre 2026

L’enregistrement utilisateur révèle une superposition des cartes et du dock pendant la fermeture : le panneau et son parent étaient tous deux fondus, avec un backdrop-filter sur le parent. La correction sépare un voile `.modal-shade` du panneau dans le même conteneur canonique. Le parent ne change plus d’opacité. Sur téléphone et écran tactile, le panneau reste entièrement opaque et glisse depuis/vers le bas, jusqu’au-delà du viewport ; sa sortie dure 200 ms. Le voile seul change d’opacité. Le flou est désactivé sur ce voile mobile afin d’éviter la composition instable du backdrop-filter sur iOS. Les animations d’opacité du panneau sur ordinateur restent conservées.

La correction ne change ni les données ni les destinations, le focus, les cibles tactiles ou le format du dock. Le contrôleur commun conserve ses annulations, son verrou de sauvegarde pendant la sortie et l’état immédiat en réduction des animations. `tests/e2e/mobile-sheet.mjs` échantillonne chaque frame des ouvertures/fermetures répétées : opacité du panneau mobile et du parent à 1, voile séparé sans flou mobile, sortie descendante, absence de débordement horizontal. Les contrôles WebKit restent des contrôles du moteur, distincts du conteneur PWA d’un iPhone physique.

Les images finales de sortie restent appliquées jusqu’au démontage React du dialogue ; elles ne sont annulées qu’après retrait du DOM. Cela empêche un retour d’une frame à la position initiale, aussi bien sur mobile que sur ordinateur.


## Hiérarchie et surfaces Atelier — 28 octobre 2026

Les six améliorations visuelles validées ensemble conservent DM Sans / Manrope et la palette Atelier. `app/atelier.css` reste l’unique propriétaire des tokens et des finitions ; il est chargé après les règles de géométrie mobile, avant les animations et la présence des menus. Les styles de mouvement restent les seuls propriétaires des transitions de dialogue.

L’accueil affirme son titre, son disponible et son budget quotidien ; la formule se sépare par une ligne sur ordinateur et reste accessible par le lien existant sur mobile. Les sections emploient une respiration de 24–28 px et des titres de 17–18 px. Les nombres financiers utilisent des chiffres tabulaires, avec repli des valeurs longues. Le disponible conserve son fond neutre et ses couleurs de statut limitées au texte.

| Token CSS canonique | Clair | Sombre | Usage |
|---|---|---|---|
| --surface-raised | #ffffff | #242725 | dialogues, au-dessus des cartes charbon |
| --surface-inset | #efeee9 | #121413 | champs et surfaces encastrées sombres |
| --forecast-surface | #fcf0e5 | #30251e | échéances et calendrier, textes abricot |
| --goal-surface | #f2ecfa | #292232 | objectifs, textes lavande |
| --surface-shadow | 0 8px 26px #253c3009 | 0 10px 28px #00000029 | relief discret du disponible |

Les accents abricot/lavande plus saturés restent disponibles pour la date actuelle, les icônes et les contrôles. Le lien vers la répartition utilise le vert doux existant. Les icônes de catégories partagées sont possédées par `app/category-icon.tsx` et réutilisées dans l’accueil et les opérations. Leurs mélanges sont calculés sur l’élément portant --category-color, jamais sur :root, pour que les variables locales soient effectivement résolues dans les deux thèmes.

Les groupes quotidiens d’Opérations présentent date, nombre et net des opérations filtrées de la journée. Catégorie et compte sont visibles sur téléphone ; le montant reste aligné à droite. Les totaux concernent le résultat filtré complet, même si une journée est répartie sur deux pages. Aucun changement du tri ni de la pagination par quarante.

`app/projection-chart.tsx` possède la projection en lecture seule : repères visibles aujourd’hui / à trente jours / minimum avec sa date ; sélection au toucher, à la souris ou par curseur natif de 0 à 30 jours. La sélection persiste après le toucher et ne requiert pas d’infobulle. Les graduations partagent la transformation de la courbe. Le masquage couvre les nouveaux repères, le curseur accessible et le tableau alternatif. Aucune modification des calculs de solde ou de récurrences. Vérification : `tests/e2e/visual-refinement.mjs` en clair/sombre, de 320 à 1440 px, moteurs Chromium et WebKit.


## Cohérence des écrans et formulaires — 28 octobre 2026

La validation utilisateur suivante étend les finitions à toutes les vues. `atelier.css` possède une hiérarchie commune : titres de page 28–38 px, sous-titres 13–14 px, titres de section 18–20 px, montants 30–32 px ; grilles espacées de 20–24 px et contrôles de carte de 44 px minimum. Les calculs et couleurs personnelles restent ceux du budget.

Réglages utilise quatre sections natives : Apparence, Budget, Données et Compte. Les liens d’ancrage ne démontent pas les formulaires ; les sous-titres de cartes sont de niveau 3 sous les titres de section de niveau 2. Le compte Google et la déconnexion sont regroupés sous Compte ; la sauvegarde, l’export et la restauration restent sous Données, avec leur confirmation inchangée.

Les cartes de comptes partagent `AccountActivity` : divulgation native animée, trois dernières opérations et trois prochaines sur trente jours, avec états vides explicites et ouverture des éditeurs canoniques. Les filtres actifs d’Opérations sont des boutons de retrait indépendants, accompagnés d’une remise à zéro. Les objectifs affichent le montant réel restant, sans promettre de prochain virement ni de date d’atteinte.

Les récurrences présentent les états Actives / En pause / Terminées et leurs compteurs. La fin passée d’une série la classe Terminée, même si son booléen active est resté vrai. Un horizon de recherche sans occurrence ne prouve pas une fin ; son texte dit explicitement « Aucune échéance sur 12 mois ». L’aide sur les dates se déplie à la demande.

`FormOptions` réutilise AnimatedDetails pour la note, la banque/couleur et la personnalisation d’objectif. Les champs restent montés, y compris repliés, et sont soumis normalement. L’édition d’une note non vide l’ouvre initialement. `ValidatedForm` révèle les ancêtres details d’un champ invalide avant de lui donner le focus ; un événement partagé annule aussi un repli encore animé. Les formulaires de compte, de récurrence et d’objectif disposent d’Annuler, comme celui d’opération. Les états vides financiers utilisent le portefeuille déjà auto-hébergé ; recherche et erreurs gardent leur iconographie explicite, sans illustration de succès.

Sur demande utilisateur, les panneaux mobiles/tactiles n’ont plus de contour clair : `atelier.css` retire leur bordure extérieure, la surface et l’ombre assurant la séparation. Les contours des champs et leurs repères de focus restent inchangés. Les couleurs forcées conservent une bordure système pour distinguer le dialogue.

## Derniers états et options — 28 octobre 2026

Les états vides sont désormais possédés par `app/empty-state.tsx` : portefeuille local pour une absence de données financières, icône explicite pour une recherche vide, titre, explication et prochaine action. Accueil, formulaires sans compte, historique d’import et rapprochement utilisent ce composant. Aucune illustration de validation n’est utilisée pour une erreur ou un chargement.

`app/interface-feedback.tsx` possède ErrorMessage (icône d’alerte statique et texte immédiatement annoncé) et LoadingState (attente indéterminée, sans pourcentage inventé). Les messages restants héritent des mêmes espacements/tokens `.form-error`. Le chargement initial conserve le logo Pécule et un message lisible ; la réduction des animations supprime sa rotation.

Les options Jours fériés et fin de série de la récurrence partagent FormOptions ; les éléments qui fixent le rythme, le jour et la date de départ restent visibles. Une série avec fin ou calendrier personnalisé ouvre initialement ses options. `revealFormControl` possède l’ouverture et le focus des erreurs, y compris la fin antérieure au début. Les valeurs repliées sont conservées et soumises comme auparavant. La validation de bout en bout couvre cette erreur, sa correction et l’enregistrement replié, les imports vides et le rejet d’un fichier trop volumineux.

## Corrections de l’audit du 29 octobre 2026

Les brouillons des formulaires budgétaires sont possédés par `FormDraftProvider` et `ValidatedForm`. Ils restent uniquement dans la mémoire de la page : aucune saisie bancaire n’est ajoutée à localStorage, sessionStorage ou IndexedDB. Les clés distinguent type de formulaire, objet, compte et objectif. Une reprise expose un message et l’action explicite « Effacer la saisie ». L’effacement rétablit les champs et leur focus ; une sauvegarde confirmée, y compris après conflit, invalide le brouillon. La fermeture des panneaux conserve les animations et la restauration du focus existantes.

Les préférences de confidentialité et de réseau utilisent les abonnements natifs via useSyncExternalStore pour conserver une hydratation correcte. Les retours OAuth conservent les messages français sans mise à jour d’état synchrone dans un effet. Les petits logos internes passent par Image sans optimisation serveur ; les images personnelles restent chargées directement par le navigateur, sans référent.

Dans Opérations, les totaux portent désormais sur le mois et les filtres sélectionnés. Les opérations futures et virements appariés sont exclus ; le solde des comptes courants reste explicitement actuel. Une note explique ce périmètre. Le statut de synchronisation possède un rôle valide et du texte accessible ; les deux régions complémentaires de l’accueil ordinateur sont nommées distinctement. Le manifeste PWA reprend #f7f5f1.


## Six axes UI/UX — 30 octobre 2026

La composition distingue le registre chronologique d’Opérations, les lignes comparables de récurrences (`RecurringItem`) et les projets d’épargne illustrés. Chaque objectif reprend sa silhouette ; à partir de 1 100 px, la première carte occupe deux colonnes. Les récurrences gardent montant, fréquence, compte, état et prochaine date visibles, avec Modifier et Mettre en pause / Reprendre explicites. La suppression est séparée des actions sûres et conserve la confirmation existante ; comptes et objectifs ont aussi un bouton Modifier nommé.

`FormSection` possède les groupes sémantiques fieldset/legend des formulaires budgétaires, en complément de ValidatedForm, FormField et FormOptions. Le montant d’opération domine visuellement et précède le type ; les aides restent près de leurs champs. La validation, les brouillons, les listes et dates natives restent canoniques.

À 760 px et moins, `ClarteDashboard` possède l’accueil court et AnimatedDetails son détail secondaire ; les deux colonnes et cinq opérations récentes de l’ordinateur sont conservées. `OperationFilterControls` partage les mêmes critères entre contrôles directs ordinateur et copie provisoire du panneau mobile. Recherche visible, critères retirables et outils d’import sous « Importer et gérer les données » limitent la densité mobile. Le contrat d’application/annulation est dans UX-CONTRACT.md.

Les finitions restent dans `atelier.css` : cibles tactiles d’au moins 44 px, focus visible partagé, pression discrète par couleur et déplacement de 1 px des boutons principaux/secondaires. La réduction des animations supprime ces transitions et ce déplacement ; les propriétaires de présence, focus et panneaux opaques restent inchangés. Palette, confidentialité et règles financières sont préservées. Vérification dédiée : `tests/e2e/ui-six.mjs` ; son protocole de captures est décrit dans `tests/e2e/README.md`.

### Accueil centré sur les comptes — 30 octobre 2026

À la demande de l’utilisateur, « Mes comptes » mène désormais l’accueil sur mobile et ordinateur. Le nom, le type et le solde de chaque compte restent visibles sans ouvrir les détails ; le montant de chaque compte porte la hiérarchie. Le total reste secondaire. La même section existante conserve Gérer, Ajouter un compte et l’éditeur de compte. Sur mobile, le disponible prévisionnel rejoint « Votre budget en détail » ; sur ordinateur il occupe la colonne secondaire. Les tokens Atelier et le calcul canonique des soldes sont conservés.

### Ajustement guidé du solde

Chaque compte présente « Ajuster le solde » sur l’accueil et la page Comptes. L’action est distincte du bouton de compte et n’est pas imbriquée dedans. AccountBalanceAdjustment réutilise le panneau canonique, FormField et ValidatedForm : compte, solde actuel, nouveau solde, écart et effet de la correction. Le nouveau montant reste vide à l’ouverture, y compris en confidentialité. Aucun nouveau token ni moteur de dialogue. La saisie accepte les formats français ; les erreurs de domaine utilisent le champ partagé avec association accessible et focus.


## Saisie quotidienne — 30 octobre 2026

Source : `docs/daily-capture-brief.md`. `app/capture-routine.tsx` et `app/capture-favorites.tsx` prolongent l’accueil et les panneaux canoniques de BudgetApp, avec les tokens Atelier et les contrôles partagés. Les soldes restent en tête ; le rituel présente une action de saisie, une revue volontaire, six raccourcis favoris au maximum sur l’accueil et les liens de rattrapage/rappel. Pas de score ni de série punitive. Les montants des favoris et de la revue suivent le masquage global.

Les favoris disposent d’un état vide et d’un gestionnaire créer/modifier/supprimer ; leur utilisation prépare le formulaire existant. Le montant reste prioritaire, la date et le compte sont visibles, la note reste progressive. « Enregistrer et continuer » reprend le compte et la date après confirmation de sauvegarde et remet le focus au montant. Les contrats de persistance, de brouillon et de revue sont dans UX-CONTRACT.md.

L’ajustement de solde propose d’abord de vérifier les opérations ou d’ajouter l’écriture manquante. En présence d’un écart, « Corriger tout de même la référence » divulgue l’effet sur les anciens soldes et exige une case explicite avant l’enregistrement. Le nouveau montant reste une saisie volontaire ; les valeurs calculées suivent la confidentialité.

`app/reminder-settings.tsx` réutilise les réglages existants : plage horaire de Paris, activation sur cet appareil, test, désactivation et liste des autres appareils. Les états de chargement, indisponibilité avec réessai, navigateur non pris en charge et permission refusée sont textuels. La permission est demandée seulement à l’activation. Sur iPhone, l’aide explique l’installation depuis Safari et iOS 16.4 minimum. Aucune nouvelle palette, aucun moteur de panneau ou de mouvement ; la réduction des animations conserve les règles partagées. La livraison réelle d’une notification reste à vérifier sur un appareil autorisé.

## Lisibilité des logos — 31 octobre 2026
`lib/brand-expansion.json` signale les marques à dessin foncé transparent par `lightTile`. `MerchantIcon` réutilise sa tuile existante et la variante `.merchant-icon-light` ; `app/atelier.css` possède `--brand-light-tile: #ffffff` dans les deux thèmes. Ce blanc est une surface d’identification de marque, bornée à la petite icône, et ne modifie pas les surfaces des formulaires ou du mode sombre. Les logos blancs historiques conservent leur variante sombre existante. Le catalogue enrichi et ses sources sont décrits dans `docs/merchant-catalogue.md`.

## Parcours iPhone — maquette approuvée le 31 octobre 2026
`app/iphone-capture.css`, chargé après les styles existants, possède l’adaptation de l’accueil et de la nouvelle saisie. Palette, polices et tokens restent Atelier. Les lignes de compte se resserrent, avec icône teintée par leur couleur existante, montant lisible et ajustement séparé ; elles donnent accès aux opérations du compte. Le grand champ de montant devient l’élément dominant de la saisie, suivi du libellé, des favoris et du contexte compte/date. Les détails secondaires sont repliés. Une barre d’actions opaque est séparée du corps défilant, sans contour blanc ni transparence du panneau pendant sa sortie. Le dock flottant et son comportement au défilement restent inchangés. Voir `docs/iphone-capture-brief.md` pour le périmètre fonctionnel et les limites de vérification du clavier iOS.

## Corrections du brief — P1
Le bloc mobile « Prochaine échéance » réutilise la carte partagée, avec ses marges et un lien d’action mint à flèche. Le dock garde sa forme flottante et son animation, avec un fond opaque commun pour les interstices et une réserve de bas de page. Les logos utilisent une même surface `--brand-light-tile` dans les deux thèmes ; les variantes historiques sont conservées dans les données mais ne changent plus cette surface. `--brand-mark-edge: #454545`, possédé par `brief-corrections.css`, ajoute un contour léger identique aux dessins transparents, notamment blancs. Les fichiers d’image restent intacts. Voir `docs/corrections/P1.md` pour les constats reproduits et ceux déjà corrigés dans la version récente.

## Fluidité des mouvements — 1er novembre 2026
Le dock garde sa géométrie et ses seuils de défilement. `MobileDock` possède désormais un ressort amorti sans rebond : une progression commune anime largeur, hauteur, espacement, libellés et bouton d’ajout. Les inversions reprennent la vitesse courante, les petites oscillations restent ignorées et aucune boucle ne tourne au repos. Le composant fixe borne le travail de géométrie à cinq cibles ; leur taille reste au moins de 44 px. L’indicateur suit directement ces dimensions pendant le mouvement. Le focus clavier expose toujours la navigation complète.

`app/motion.css` possède les durées et courbes partagées, lues par `motionSettings` pour `useModalMotion` et `AnimatedDetails`. Arrivées décélérées, sorties plus courtes et continuité des panneaux restent canoniques ; aucune nouvelle bibliothèque. Le changement de destination utilise un fondu court sans déplacement ni délai d’interaction (`useViewMotion`), pas une chorégraphie de cartes au défilement. Les notifications gardent leur ancrage horizontal pendant l’entrée. Les illustrations de confirmation et l’opacité des panneaux sont conservées. La réduction des animations règle le dock immédiatement, supprime les déplacements des panneaux et conserve tous les retours textuels ; un changement de préférence en cours interrompt le mouvement.

## Mouvement commun à toutes les interactions — 1er novembre 2026
Le menu validé conserve son ressort et sa géométrie. À cette étape, `motion.css` était chargé en dernier ; l’ordre courant est celui de `app/layout.tsx`. Il possède les durées et les transitions des contrôles, champs, segments et lignes : pression 110 ms, retour décéléré 260 ms, état 240 ms. Les flèches, illustrations, progression d’épargne, confidentialité, sélections et étapes d’import consomment les mêmes tokens, avec une durée adaptée à leur fonction. Les options du menu ont un léger décalage borné à 50 ms et un fondu sans translation concurrente à leur pression.

`AnimatedDetails` emploie un ressort amorti qui conserve sa vitesse lors d’une inversion et suit les changements de hauteur des contenus imbriqués ; ses styles temporaires sont retirés au repos. Le redimensionnement, une validation exigeant un champ et la réduction des animations règlent immédiatement la géométrie utile. Les filtres validés et pages d’Opérations ainsi que le filtre des récurrences réutilisent `useViewMotion`, un fondu interrompable sans déplacement ; la recherche n’anime pas le contenu à chaque frappe. Le curseur SVG de projection et son point utilisent des transformations courtes, sans interpolation des données financières. Les confirmations Lottie gardent la lecture unique, interpolent leurs images et passent doucement de leur symbole de secours au canvas. Fermer une notification utilise un court fondu ; son expiration conserve sa durée habituelle. Les erreurs gardent une annonce immédiate. Aucun effet ne retarde le masquage des montants.

## Harmonisation des interactions — 1er novembre 2026
`ValidatedForm` possède la variante avec `actions` : le corps et sa validation défilent dans `.panel-form-body`, les actions restent séparées dans `.panel-form-actions`. Compte, éditeur d’opération, récurrence, objectif, virement/versement, favoris et filtres l’utilisent. La saisie rapide garde sa variante à corps et pied séparés, avec « Enregistrer et continuer ». Le propriétaire de présence, le focus, les brouillons et les confirmations restent les mêmes. `useModalViewport` suit aussi le corps de ces formulaires pour garder le champ actif dans la zone visible.

`SubmitButton` garde le libellé et un emplacement d’icône constant pendant l’attente, expose `aria-busy` et bloque les nouveaux clics. `interaction-harmony.css` possède `--control-radius:12px`, `--control-height:48px`, `--selection-radius:12px` et `--panel-content-gap:20px`. Les segments, radios de saisie et filtres de récurrences partagent l’accent Atelier et son texte contrasté. Les en-têtes, corps et actions reprennent la surface existante du panneau (`--panel-surface` : --bg en clair, --surface-raised en sombre). Les corps réservent 6 px pour ne pas couper le focus. Les actions compactes et petites icônes gardent au moins 44 px sur téléphone. Les suppressions de compte et d’opération restent distinctes du pied de sauvegarde.

Les parcours à étapes, le rapprochement et la correction de référence gardent leurs actions propres : leur confirmation est liée au récapitulatif ou à l’accord explicite. Aucune règle financière n’est déplacée. La page principale garde son défilement naturel ; seule la variante de formulaire du dialogue est bornée.

## Diagnostic d’import sans en-tête — 3 novembre 2026
Le profil reconnu réutilise le parcours BankImport et son information neutre `.info-callout` avec `role=status`. Il explique les colonnes reconstituées et l’exclusion des lignes de solde ; le choix artificiel de ligne d’en-tête est retiré pour ce seul profil. Les contrôles d’association et d’impact restent les mêmes. Aucune nouvelle palette ni animation ; les thèmes et le repli des textes suivent les composants existants.


## Direction Wallet — validation complète du 4 novembre 2026
Source visuelle approuvée : maquette `outputs/design-proposals/pecule-wallet.html` et captures clair/sombre. Le brief remplace la palette Atelier et l’accueil espacé par des cartes de compte empilées, une lecture dense et une transition du compte vers son détail. `app/wallet.css`, chargé en dernier, possède les tokens actifs : fond clair #f2f3f7, surface #ffffff, texte #15171d, accent #245af3 ; sombre #090b10, surface #171a22, texte #f3f5fa, accent de texte #8caaff. Les actions restent cobalt avec texte blanc ; aucun bleu marine de fond. Les signaux négatif/attention/confort restent possédés par budget-signal.css.

`WalletAccounts` montre jusqu’à trois comptes réels avec au moins 44 px de bande exposée. Le compte courant mène la pile ; tous les autres comptes sont accessibles depuis le titre et son nombre explicite. Zéro compte propose la création, un seul garde sa carte entière, et les noms longs restent consultables dans le détail. Aucune carte fictive n’est injectée. `lib/wallet-presentation.ts` traduit les anciens préréglages de couleur vers cobalt, or, violet et accents francs, sans réécriture des comptes ou objectifs ; les couleurs personnalisées sont conservées. Les choix de couleur et tuiles utilisent la même traduction. Le texte noir/blanc est choisi pour un contraste d’au moins 4,5:1.

Le détail du compte utilise le dialogue canonique de BudgetApp et useModalMotion. Son entrée et sa sortie relient la carte déclenchante aux dimensions du panneau, sans transparence du corps. Un geste sur l’en-tête permet le retour ; Fermer et Échap restent équivalents et le focus revient à la carte. Le détail réutilise AccountActivity, déplié par défaut dans cette variante, et les formulaires existants. Ajouter, virement et import neuf reprennent le compte sélectionné ; un brouillon d’import existant reste prioritaire.

L’accueil conserve les comptes au premier plan, quatre raccourcis, les onglets Aperçu/Opérations/Prévisions, les dépenses réelles du mois (virements exclus), les charges de l’horizon canonique, deux opérations récentes et un objectif réel. Les autres opérations, le disponible, la répartition, le calendrier et la projection restent accessibles. Le rituel de saisie et les favoris sont conservés dans une divulgation. Les nombres ne sont pas interpolés. Le masquage couvre soldes, libellés accessibles, totaux, pourcentage et progression d’objectif ; les animations se règlent immédiatement avec la réduction des mouvements. Sur ordinateur, la pile occupe une colonne et les repères une seconde. Le document garde son défilement naturel.

La transition carte/panneau fige sa géométrie dans les images clés, puis retrouve la disposition normale : l’alignement flex centré ou en bas du voile ne doit pas déplacer le point de départ pendant que la hauteur change. Le test Wallet compare le rectangle initial à celui de la carte dans les deux moteurs.

## Finition Wallet — continuité des gestes et des panneaux
Le retour du détail de compte utilise le ressort amorti partagé (`springStep`) : reprendre l’en-tête conserve exactement sa position affichée, sans revenir à la position du lâcher précédent. Une pause annule la vitesse de fermeture ; un second pointeur n’interrompt pas le geste. Retour au repos, réduction des mouvements, masquage du document et redimensionnement nettoient les styles temporaires et les boucles. La transition entre deux contenus du dialogue fige aussi ses rectangles de départ et d’arrivée, pour éviter le déplacement induit par son alignement flex.

Le fondu des onglets concerne uniquement leur contenu ; leurs libellés et l’indicateur restent stables. Les cartes gardent leurs bandes tactiles fixes : le survol sur ordinateur modifie légèrement leur lumière et leur ombre, sans translation. Les barres de défilement reprennent des gris froids dans les deux thèmes. Aucune nouvelle animation de données, palette ou bibliothèque.

## Gestes Wallet et appui prolongé
Mode Operate, dans la direction Wallet existante. `Pressable` conserve un bouton natif : appui simple pour le parcours habituel, maintien de 480 ms pour l’aperçu, annulation au déplacement de 8 px ou au scroll. Un relief court signale le maintien ; le dialogue canonique assombrit le contexte et présente les actions. Aucun nouveau moteur de présence ni dépendance. Le composant `OperationGesture` couvre les opérations enregistrées de l’accueil, du journal et de l’activité de compte ; les échéances virtuelles conservent leur action d’origine. Le bouton « … » offre le même aperçu sans geste chronométré. Les transferts liés n’offrent pas la duplication d’un seul côté.

Sur téléphone, le contenu des onglets suit le doigt puis se règle. Le bord de 24 px reste disponible pour iOS et le défilement vertical est natif. Sur une opération, le balayage gauche révèle Modifier/Autres actions ; le balayage droit peut revenir à l’onglet précédent. Les cibles de compte gardent leur pile et leur appui simple ; le maintien ouvre les raccourcis du compte réel. Le + peut être tiré vers le haut pour une dépense ou maintenu pour déployer Dépense/Revenu/Virement, puis sélectionné au relâchement. La palette se ferme à l’extérieur ou avec Échap. Les panneaux canoniques peuvent être tirés depuis leur en-tête, en réutilisant le ressort et les brouillons existants. Les comportements réduits enlèvent les transformations, sans retirer les actions.

## Profondeur Wallet — 6 novembre 2026
Source approuvée : `outputs/depth-proposals/pecule-depth.html`, comparaisons clair/sombre et démonstration animée. `wallet-depth.css`, chargé après les gestes, possède les ombres de compte, de maintien et d’aperçu, ainsi que le reflet directionnel borné aux cartes. Les identités et couleurs personnalisées restent les mêmes ; aucune rotation permanente ne modifie les bandes de la pile.

`Pressable` décrit désormais deux temps : compression immédiate, puis soulèvement à 120 ms avant l’ouverture existante à 480 ms. La variante `depth` des comptes suit la position du pointeur avec des angles bornés ; son rectangle est lu une fois à l’appui. Déplacement, scroll, annulation, perte de capture, changement de préférence et redimensionnement retirent les attributs, variables et minuteries. Aucun rendu React ni boucle ne tourne à chaque mouvement. Les opérations ont un relief plus discret ; la palette du + accompagne la sélection sans déplacer le dock.

Les aperçus opération/compte conservent le dialogue canonique et son défilement. Leur surface externe devient transparente ; l’aperçu et le groupe d’actions portent séparément l’élévation. L’opération présente date réelle, montant, compte et catégorie. Le fond inerte recule de 1,2 %, autour du viewport visible même en bas d’un journal ; le voile a un flou limité à 2 px. L’entrée de ces aperçus est courte, sans trajet depuis le bas de l’écran. Le retour restitue le fond pendant la fermeture. Les autres panneaux gardent leur langage existant.

La réduction des animations retire inclinaison, recul et flou ; couleur, texte, actions et confidentialité restent immédiats. Le contraste renforcé remplace la matière par des surfaces et contours système. Aucun montant n’est interpolé, aucun geste ne sauvegarde une écriture.

## Aperçu de solde à la saisie — 10 novembre 2026
Le premier placement de la maquette est approuvé : compte identifié et comparaison du solde courant avec l’effet isolé de la saisie, immédiatement sous le montant. `OperationBalancePreview` réutilise `ValidatedForm` et les tokens Wallet, sans nouvelle ombre ni animation de nombre. Les états incomplet, futur, négatif et privé sont explicités. La variante clavier reste compacte ; le propriétaire du viewport du panneau conserve la priorité au champ actif. Voir `docs/operation-balance-preview.md`.

## Abonnements et attente hors connexion — 11 novembre 2026
La section Abonnements réutilise les cartes, listes et tokens Wallet : deux totaux, puis paiements/récurrences, action explicite Gérer ou Prévoir la suite. Les hausses sont des signaux à vérifier, masqués avec les montants. L’attente locale utilise AnimatedDetails et les formulaires canoniques, sans nouvelle palette ni mouvement. Le formulaire statique hors connexion reprend les fontes, surfaces, cibles de 44 px et thèmes Wallet, avec des champs natifs de 16 px minimum. Il ne présente aucun solde fictif. Voir `docs/subscriptions-offline.md` pour préparation, limites et synchronisation.

## Lisibilité iPhone — 12 novembre 2026
Retour utilisateur : textes et contrôles difficiles à lire sur téléphone. `wallet.css` possède désormais l’échelle mobile : corps/actions 16 px, métadonnées 14 px et labels de formulaire 15 px. Les libellés du dock restent à 12 px (11 px sous 360 px) avec une ligne de hauteur explicite et la largeur adaptée ; ses gestes et noms accessibles sont conservés. La pile Wallet, ses montants et sa palette restent identiques. Les graphes utilisent le même plancher de métadonnées.

La bordure des contrôles utilise `--control-border` (#858fa1 clair, #748097 sombre), distincte de `--line` réservée aux séparateurs. Le formulaire statique hors connexion est l’adaptateur autonome de ces deux valeurs. Les paragraphes d’aide restent à 14 px ; descriptions principales et décisions à 16 px. Les définitions financières gardent leurs grands montants.

Le journal précède l’analyse des dépenses et son explication détaillée. L’introduction mobile est compacte, l’ajout reste accessible par le + global. En saisie rapide, compte et date précèdent les aides et occupent chacun une ligne sur téléphone ; les deux soldes de l’aperçu deviennent deux lignes lisibles. Aucun calcul, formulaire natif, brouillon, mutation ou propriétaire de défilement n’est remplacé. Preuves : `tests/e2e/mobile-readability.mjs`, références Wallet et suite d’aperçu de solde.

## Ajout d’opération avec clavier — 12 novembre 2026
Le retour utilisateur vise les trois problèmes simultanés : lecture, chevauchements et clavier. Le panneau conserve l’échelle lisible et les limites des champs, puis adopte un cadre compact pendant la réduction réelle du viewport : titre 18 px, commandes tactiles 44 px, une seule ligne d’enregistrement. Fermer reste disponible ; « Masquer le clavier » expose de nouveau Annuler et Enregistrer et continuer. Le mode compact reste actif pendant la fermeture native du clavier et ne réserve que la zone sûre encore présente au-dessus du viewport visible.

Les notifications de saisie appartiennent au corps défilant : elles n’en retirent plus une bande fixe après un enregistrement enchaîné. `useModalViewport` déplace uniquement le scroller canonique, avec marge de focus, en observant les changements de dimensions et de contenu. La priorité reste au champ actif ; montant et aperçu sont montrés ensemble quand leur hauteur le permet. Aucune réduction supplémentaire de police n’est employée pour faire entrer le formulaire. Voir `docs/capture-keyboard.md` et `tests/e2e/capture-clarity.mjs`.

## Ouverture Pécule approuvée — 12 novembre 2026
Source approuvée : `outputs/launch-preview/pecule-ouverture.html`, aperçu clair/sombre et vidéo. Le lancement utilise l’identité Pécule existante : marque bleue104 px, mot Manrope36 px et signature15 px sur fond Wallet. `launch.css` est l’adaptateur autonome de la palette avant l’initialisation du thème ; `LaunchScreen` possède le markup commun au fallback serveur, au chargement du budget et aux images iPhone. Le reflet est unique et borné à la marque.

`loading.tsx` fournit ce visuel pendant le streaming serveur, puis le budget personnel conserve le même composant tant que sa lecture n’est pas terminée. La sortie décorative dure280 ms (80 ms sans déplacement en mode réduit), sans minimum de chargement ni interception des commandes. Les comptes peuvent apparaître pendant ce fondu ; aucun montant n’est interpolé. La suppression du visuel possède aussi un repli explicite si l’animation ne s’exécute pas. Les retours ordinaires, rafraîchissements de données et restaurations depuis une autre application ne relancent pas la séquence.

Les56 PNG natifs couvrent14 formats d’iPhone, deux orientations et deux thèmes système. Ils sont générés depuis le composant et les fontes réels par `npm run assets:launch`, avec empreinte des sources pour bloquer les fichiers obsolètes en CI. iOS possède la sélection et le cache de son écran initial ; le thème enregistré dans Pécule prend ensuite le relais dans le document. Voir `docs/launch.md`.

## Continuité des enregistrements — 13 novembre 2026
La saisie confirmée conserve son identité jusqu’à une ligne déjà visible du journal, sans déplacer la page. Un virement présente les comptes Wallet sélectionnés et relie leurs cartes au moment de la confirmation. `app/save-continuity.ts` et `app/transfer-preview.tsx` portent cette variante, avec les tokens existants ; le panneau et les calculs conservent leurs propriétaires. La réduction des animations retire les déplacements. Voir `docs/save-continuity.md`.

## Gestes Wallet — 14 novembre 2026
Les six maquettes prolongent les propriétaires canoniques : `useModalMotion` garde le déploiement des comptes et l’entrée des aperçus ; `Pressable`/`OperationGesture` révèlent les actions derrière une ligne ; `SwipeTabs` expose temporairement un voisin inerte pendant le déplacement. `SaveOutcome` remplace le formulaire après import ou ajustement confirmé, sans notification flottante concurrente. Les tokens restent possédés par `motion.css`, `wallet.css` et `wallet-depth.css`. Détails et vérification : `docs/save-continuity.md`.

## Typographie Inter — 14 novembre 2026
La variante Inter de la maquette typographique est validée pour publication : Inter pour les titres et montants, DM Sans pour le corps, Manrope pour la marque. Les poids par rôle sont possédés par `wallet.css`, sans changement de palette ni réduction des champs mobiles. La saisie hors ligne suit les mêmes rôles. Source visuelle : `outputs/typography/pecule-typographie.html` ; vérification : `tests/e2e/typography.mjs`.

## Consolidation de l’audit — 18 novembre 2026

Les corrections de l’audit conservent Wallet et les graisses fines. La palette et les fontes partagées sont extraites dans `theme.css`, importée après `globals.css` ; les anciennes déclarations équivalentes ont été retirées. Le sombre utilise des niveaux neutres #090909 / #171717 / #202020 / #121212. Les couleurs financières et identités de comptes gardent leur sens. Les onglets d’accueil affichent Aperçu / Activité / Prévisions ; le dock garde Opérations pour le journal global. Les onglets passent à 14 px ; les aides mobiles gardent leur échelle 14 px existante.

`useModalMotion` garde la présence et les interruptions. `morphModalSurface` anime une surface temporaire vide et inerte par transformation ; les champs restent à leur taille finale. Aucun clone de montant, nouvelle bibliothèque ou attente de sauvegarde n’est ajouté. Les tailles et positions ne sont plus interpolées image par image par ce moteur. Les modes réduit, clavier, redimensionnement et annulation nettoient la couche.

Inter est livré en sous-ensemble latin variable, avec accents combinés et licence conservée. La génération est documentée dans `docs/font-assets.md`. Le cache hors ligne dépend aussi des octets des trois fontes. Les éditeurs d’opération, compte et virement sont séparés de BudgetApp, qui reste propriétaire de la sauvegarde financière et des conflits. Référence de livraison : `docs/audit-2026-11-18.md`.

## Corrections de la revue — 25 novembre 2026
Premier lot de la revue de design validée par l'utilisateur. `app/visual-fixes.css`, chargé en dernier, porte les ajustements de mise en page ; aucune nouvelle couleur ni nouveau composant.
- Progression d'objectif : `goalProgress` (`lib/budget-presentation.ts`) fournit la part et le pourcentage affiché, arrondi vers le bas, à l'accueil comme dans Épargne.
- Champs de montant : `inputAmount` affiche toujours les centimes (« 4.80 », jamais « 4.8 »), zéro reste « 0 ».
- Aperçu de solde avant saisie : un tiret discret en couleur secondaire ; le texte « À préciser après le montant » reste pour les lecteurs d'écran.
- Le vert des revenus n'apparaît qu'au-dessus de zéro.
- « Annuler » est partout un texte gris non souligné ; le survol n'existe que sur les appareils à pointeur.
- Carte de compte : un seul séparateur entre la vérification bancaire et l'activité.
- iPhone : les libellés se coupent entre les mots (césure française) et les montants restent sur une ligne ; l'état de synchronisation affiche son texte dès qu'il n'est pas « Synchronisé ».
- Tablette et ordinateur : les textes secondaires mesurés entre 9 et 11 px passent à 12 px ; les pastilles de compteur de la barre latérale gardent leur taille.
- Séparateur des milliers : dans les textes en DM Sans, l'espace fine U+202F est servie par Inter (voir `docs/font-assets.md`), car le sous-ensemble DM Sans ne la contient pas.

## Revue de design, lot 2 — 25 novembre 2026
À la demande de l'utilisateur. Les comptes restent en tête de l'accueil (décision du 30 octobre) ; la liste sous la pile Wallet gagne une première ligne « Disponible d'ici le … » (montant, montant par jour et niveau du signal), qui ouvre l'explication du calcul. La ligne de prévision d'un compte prend pour titre « Prévu au … » et le nom du compte en sous-titre : son montant ne se lit plus comme un second solde. Le masquage couvre la nouvelle ligne.
Entre 761 et 1 099 px, la barre latérale se réduit à ses icônes (76 px) avec le logo ; les libellés restent pour les lecteurs d'écran et en info-bulle (`title`), la phrase « Les petits pas » et le détail du profil reviennent à partir de 1 100 px.

## Revue de design, lot 3 — 25 novembre 2026
À la demande de l'utilisateur, une seule entrée pour ajouter. Les quatre raccourcis ronds de l'accueil (Ajouter, Virement, Ajuster, Importer ; décision du 4 novembre) sont retirés : le « + » ouvre déjà une dépense, et ces quatre actions restent dans le détail de chaque compte, à un toucher de la carte. Sous le formulaire de saisie, « Autre chose » propose Récurrence, Objectif, Compte et Import CSV. Le menu « Ajouter » (bouton flottant ordinateur, ancien titre « Une action, en un geste. ») devient une liste compacte : dépense, revenu et virement d'abord, puis le reste ; libellés inchangés.
Scripts de vérification locaux à reprendre : `account-capture-confidence`, `mobile-readability`, `operation-balance-preview`, `outlook-import-brief`, `subscriptions-offline`, `capture-clarity` et `launch` passent encore par `.wallet-home-accounts > .wallet-quick-actions`. `design-finish`, exécuté en CI, est à jour.

## Revue de design, lot 4 — 25 novembre 2026
À la demande de l'utilisateur, le dock iPhone devient Accueil, Opérations, Budget, Épargne ; il remplace Accueil, Opérations, Comptes, Plus (décision du 27 octobre). Comptes reste à un toucher depuis « Mes comptes » sur l'accueil (Accueil reste allumé), Réglages depuis l'en-tête. Budget réunit Équilibre et Récurrences : un sélecteur à deux segments en haut de ces pages permet de passer de l'une à l'autre (iPhone seulement ; la barre latérale ordinateur ne change pas).
Sur ordinateur (à partir de 1 100 px), chaque récurrence tient sur une ligne : nom et montant, état et prochaine date, puis les actions. Modifier et Mettre en pause restent visibles (décision du 30 octobre), Supprimer reste à part.
Les explications longues passent derrière un « i » (`app/info-note.tsx`, élément `details` natif) : le titre reste visible, le détail s'ouvre au toucher. Concerne Épargne, Comptes, la vue Équilibre et les abonnements.

## Revue de design, lot 5 — 25 novembre 2026
Quatre fonctions validées par l'utilisateur ; aucune nouvelle couleur.
- Recherche globale : une loupe dans l'en-tête (et la touche « / ») ouvre une recherche dans tous les mois, les récurrences, les objectifs et les comptes. Accents, majuscules et montants écrits à la française (« 4,80 », « 1 250 ») sont reconnus ; les opérations futures sont exclues ; 25 opérations au plus, les plus récentes d'abord (`lib/global-search.ts`). La recherche de la page Opérations reste limitée au mois affiché.
- Jour de paie : dès qu'un revenu « Salaire » du mois est enregistré sur un compte courant, l'accueil propose sous les comptes de mettre de côté la réserve mensuelle restante de chaque objectif, en un toucher, sous forme de virements vers le premier compte d'épargne (comme « Enregistrer un versement »). « Plus tard » masque la proposition jusqu'à la paie suivante, sur cet appareil.
- Fin de période serrée : quand le disponible par jour passe sous le seuil de confort (Réglages), l'accueil liste les plus grosses dépenses prévues d'ici la paie ou la fin du mois, chacune décalable au jour suivant la période. Pour une récurrence, seule cette date bouge (même règle que la modification d'une occurrence). Couleurs du signal « Attention » / « Négatif » existantes.
- Raccourcis de l'icône (Android et ordinateur ; iPhone ne les propose pas) : Dépense, Revenu, Opérations, Épargne, via `/?raccourci=…`.
Les deux cartes de l'accueil se masquent avec les montants.

## Liquid Glass, lot 1 — socle — 25 novembre 2026
Refonte visuelle demandée par l'utilisateur (conception : `docs/superpowers/specs/2026-11-25-liquid-glass-design.md`, plan : `docs/superpowers/plans/2026-11-25-liquid-glass-lot1-socle.md`). Elle remplace la direction Wallet (Revolut, Apple Wallet) par un mélange « chaleureux + verre + Liquid Glass d'Apple », écran par écran sur cinq lots ; ce premier lot pose le socle.
- Thèmes : Pêche (défaut), Lavande, Menthe, Océan, Nuit (le thème sombre) et Automatique, choisis dans Réglages par des vignettes d'aperçu, par appareil. Le mode reste dans `pecule-theme` (next-themes, `data-theme`) ; la palette claire dans `pecule-palette` (`data-palette`, posée avant le premier rendu par `paletteBootstrap`). « Clair » devient Pêche, « Sombre » devient Nuit, « Automatique » garde la dernière palette claire le jour.
- Couleurs dans `app/theme.css` ; `tests/theme-contrast.test.mjs` vérifie 4,5:1 pour le texte, le texte secondaire et l'accent sur le fond, les cartes, le verre et directement sur chaque tache colorée, dans chaque thème. Action corail `#bf4f2a` (dégradé `#e47a55` → `#bf4f2a`), Nuit `#f0936f` avec texte sombre.
- Fond : trois taches floues (`--wash-1..3`, opacité `--wash-opacity`) qui dérivent en 38 à 54 s, à l'arrêt quand la page est cachée ou que les animations sont réduites (`app/glass-backdrop.tsx`).
- Verre (`app/glass.css`) : barre du bas en capsule avec bulle glissante, bouton + corail dans un anneau de verre, boutons ronds d'en-tête, en-tête iPhone translucide, feuilles plus opaques (86 %) avec léger rebond, barre latérale décollée des bords sur ordinateur, enfoncement à l'appui. Repli opaque (`--glass-solid`) sans `backdrop-filter` ou avec « réduire la transparence ».
- Police : Nunito partout dans l'application ; l'espace fine des milliers reste servie par Inter. Le logo, l'écran de lancement et la page hors connexion changent au lot 5.

## Liquid Glass, lot 2 — accueil et ajout — 26 novembre 2026
Plan : `docs/superpowers/plans/2026-11-26-liquid-glass-lot2-accueil.md`.
- Accueil : une plaque de verre en tête, « Ce qu’il vous reste jusqu’à la paie » (ou « jusqu’au … »), le montant en grand, une pastille « x € par jour · tout va bien / attention / négatif » colorée par le signal, et la tirelire (`app/home-hero.tsx`). Elle ouvre l’explication du calcul et remplace la ligne « Disponible » de la liste sous les cartes (liste renommée « Soldes et prévisions des comptes »). La décision du 30 octobre (comptes en tête) est ainsi revue : le disponible passe devant, comme sur les maquettes validées.
- Chiffres animés (`app/animated-amount.tsx`, `lib/count-up.ts`) : le disponible et les soldes des cartes défilent en 700 ms jusqu’à leur valeur ; immédiat si les animations sont réduites ou les montants masqués.
- Tirelire (`app/piggy.tsx`, `lib/piggy.ts`) : sourcils et bouche inquiets quand le signal est « attention » ou « négatif » ; saute et avale une pièce quand l’épargne des objectifs augmente dans le même budget (jamais au chargement ni en changeant de budget).
- Verre : résumé du mois, prévisions, dernières opérations, objectif (jauge qui se remplit), aides du lot 5, onglets Aperçu / Activité / Prévisions en capsule avec bulle. Les cartes de compte gardent leur couleur, opaques car empilées, avec un reflet et un bord lumineux.
- Feuille d’ajout : type en capsule de verre, montant centré en très grand, champs et aperçu du solde en verre léger, bouton principal en dégradé corail.

## Liquid Glass, lot 3 — opérations et recherche — 26 novembre 2026
Plan : `docs/superpowers/plans/2026-11-26-liquid-glass-lot3-operations.md`.
- Opérations : résumé du mois et outils (recherche, Filtrer, imports) en verre ; la carte de liste disparaît, chaque jour devient une plaque (`.date-block`). Les plaques des jours sont opaques (`--glass-solid`, bord lumineux, sans flou) car les lignes doivent rester opaques pour cacher les actions de glissement ; cela évite aussi un flou par jour.
- Recherche de la page en capsule de verre ; « Filtrer », imports et filtres actifs en pastilles de verre ; sélecteur Toutes / Dépenses / Revenus en capsule avec bulle, sur iPhone (feuille) comme sur ordinateur.
- Recherche globale : champ en capsule, groupes de résultats en plaques, titres de groupe en minuscules (plus de capitales espacées).
- Boutons principaux de l’application en pastille corail dégradée.

## Liquid Glass, lot 4 — budget, épargne, comptes — 26 novembre 2026
Plan : `docs/superpowers/plans/2026-11-26-liquid-glass-lot4-budget-epargne-comptes.md`.
- Équilibre, Récurrences, Épargne et Comptes : cartes en plaques de verre ; carte d’introduction de l’épargne en verre teinté lavande ; boutons secondaires en pastilles de verre ; sélecteur de mois en capsule.
- Filtres de récurrences (Toutes, Actives, En pause, Terminées) et sélecteur Équilibre / Récurrences en capsules avec bulle. En Nuit, le texte des bulles actives prend la couleur du texte principal (l’accent tombait à 3,3:1).
- Jauges (objectifs, enveloppes 50/30/20) arrondies, qui se remplissent à l’ouverture ; immobiles si les animations sont réduites.
- Pastilles d’état des récurrences sur base claire presque opaque pour garder 4,5:1 sur tous les fonds.

## Liquid Glass, lot 5 — finitions — 26 novembre 2026
Plan : `docs/superpowers/plans/2026-11-26-liquid-glass-lot5-finitions.md`. Dernier lot de la refonte : tous les écrans suivent désormais la direction « Liquid Glass chaleureux ».
- Réglages et pages de connexion (connexion, mot de passe oublié, réinitialisation, déconnexion) en plaques de verre ; liens de section et actions secondaires en pastilles ; bouton principal en pastille corail.
- Identité : logo « pécule. » en Nunito 900 corail (`--font-brand`) ; marque « P. » corail en dégradé (`public/favicon.svg`) ; icônes de l’app régénérées par `scripts/generate-icons.mjs` ; 56 images de démarrage iPhone régénérées (fond Pêche clair, Nuit sombre, taches de couleur).
- Barre d’état iPhone à la couleur du thème clair choisi (`meta theme-color`, posée avant le premier rendu puis à chaque changement) ; un changement de thème se propage aux autres fenêtres ouvertes.
- Page hors connexion en Nunito, couleurs Pêche / Nuit et fonds des autres thèmes ; Nunito mise en cache hors ligne.

## Réduire la transparence et finitions — 26 novembre 2026
- Réglages › Thème : interrupteur « Réduire la transparence », par appareil (`pecule-transparency`, posé avant le premier rendu par `paletteBootstrap`). Safari ne transmet pas le réglage d’accessibilité de l’iPhone ; ce choix remplace tout le verre par sa teinte opaque (`--glass-solid`), retire les flous et arrête la dérive du fond.
- Tuile « Ajouter un compte / un objectif » en verre pointillé ; filtres de récurrences inactifs réactifs au survol ; jauges qui se remplissent par découpe (coins intacts) ; liens principaux et boutons de suppression en pastilles ; sur l’écran de démarrage, « Ouverture de Pécule » descend sous 560 px de hauteur pour ne plus frôler le slogan.

## Récurrences en un coup d’œil — 26 novembre 2026
- Accueil › Aperçu : bloc « Récurrences » en premier (`app/recurrence-week.tsx`). Reste des charges récurrentes à payer avant la paie (ou d’ici la fin de période) avec sa jauge, les 7 prochains jours en pastilles (point corail = charge, vert = revenu, aujourd’hui cerclé), puis la liste de la semaine. Toucher un jour ne montre que lui ; « Toute la semaine » revient. Une ligne ouvre la récurrence ; « Le mois » ouvre la page Récurrences.
- Récurrences : calendrier du mois en tête (`app/recurrence-calendar.tsx`), semaines commençant le lundi, mois précédent / suivant, détail du jour choisi. Sur ordinateur, grille à gauche et détail à droite.
- Calculs purs dans `lib/recurrence-calendar.ts` (seules les opérations issues d’une récurrence active comptent ; les opérations ponctuelles prévues restent dans « À venir »). Montants masqués respectés, jauge vide quand ils le sont.
- Passe après essai sur iPhone : le bloc montre 3 lignes puis « Voir les N autres » (dépliage sur place) ; chaque ligne prend l’icône du marchand ou de la catégorie, comme les autres listes ; libellés 700, montants 800 en chiffres tabulaires. Le résumé du mois affiche « Revenus de {mois} » au lieu de « Charges à venir » (redondant avec le bloc, et à 0 € quand les charges tombent le jour de paie). « Dernières opérations » devient une plaque de verre opaque (titre dedans, lignes sans dalles) et les actions pleine largeur de l’accueil des pastilles de verre.
- Sans objectif d’épargne, « Créer un objectif d’épargne » est une tuile « ajouter » en verre pointillé avec son « + », à 12 px de la carte au-dessus (elle y était collée) ; les autres boutons pleine largeur de l’accueil gardent aussi cet écart.

## Noms lisibles — 26 novembre 2026
- `lib/readable-label.ts` : un libellé écrit comme les banques (tout en capitales) devient un nom lisible. Préfixes de paiement retirés (CB, PRLV SEPA, VIR…), dates, numéros et références retirés, minuscules sauf sigles connus (LCL, EDF, SNCF…), accents des mots courants (échéance, prêt…). Achat par carte d’une enseigne reconnue → nom de l’enseigne. Les libellés écrits à la main ne sont jamais touchés.
- Données : `bankLabel` facultatif sur les opérations et les récurrences (le libellé exact de la banque), `settings.labelNames` (au plus 200 noms mémorisés, clé = libellé sans dates ni numéros). L’identité d’une ligne bancaire (`transactionKey`) utilise `bankLabel` : un relevé réimporté reconnaît les opérations renommées.
- Import : à l’étape de vérification, « Des noms plus lisibles » liste les noms proposés (case à décocher, nom modifiable, « Garder tous les libellés de la banque »). Seules les opérations du lot sont renommées.
- Fiche d’une opération importée ou d’une récurrence renommée : le champ s’appelle « Nom », le libellé de la banque est affiché dessous avec « Revenir au libellé d’origine », et « Garder ce nom pour la suite » (seulement quand le nom diffère de la proposition automatique) le mémorise pour les prochains imports.
- Réglages › Noms des opérations : « Rendre lisibles N libellés » pour ce qui est déjà dans le budget, « Remettre les libellés de la banque » pour tout annuler.

## Accueil iPhone en tuiles — 26 novembre 2026
- Sur iPhone (écran compact), l’accueil devient un tableau de bord d’un coup d’œil (`app/home-tiles.tsx`), d’après la maquette « A · Tuiles » : héros du reste jusqu’à la paie, conseils du mois et alertes s’il y en a, puis quatre tuiles de verre (Comptes, Récurrences, mois en cours, Objectif ou tuile pointillée « Créer un objectif d’épargne »), dernières opérations, et deux sections repliées : « Prévisions et calcul du disponible » (calcul, prévision par compte, graphique, jours qui viennent) et « Ma saisie et mes favoris ». Chaque tuile ouvre sa page. Les onglets Aperçu / Activité / Prévisions restent sur ordinateur, inchangé.
- Étape suivante prévue : le mode édition (déplacer, retirer, ajouter, taille) avec « Revenir à l’accueil par défaut ».

## Épargne : le livret au centre — 26 novembre 2026
- Avec un compte d’épargne, « Mon épargne » part du solde réel du livret (`app/savings-overview.tsx`, calculs dans `lib/savings.ts`) : solde du jour aux couleurs du compte, ce qui a été mis de côté ce mois-ci, barres des 6 derniers mois (seulement depuis l’ouverture du compte dans Pécule) et rythme moyen, coussin de sécurité en mois de dépenses (dépenses des comptes du quotidien sur les 3 derniers mois complets, hors virements et catégorie « Épargne » ; 3 mois conseillés), enveloppes, mouvements du livret et virement mensuel. Plusieurs livrets : sélecteur en haut. Sans compte d’épargne, la page d’objectifs reste comme avant.
- Enveloppes : un objectif avec `accountId` est une part d’un compte d’épargne ; son montant (`saved`) dit à quoi sert cette part, le montant visé devient facultatif. « Libre » = solde − enveloppes ; un dépassement s’affiche en avertissement. Les objectifs suivis à part restent sous « Suivis à part » avec « Ranger dans … » (`app/savings-setup.tsx`) : rien ne change sans confirmation ; on choisit les objectifs, et on peut remplacer leurs réserves mensuelles par un virement mensuel du même total.
- Virement mensuel : une récurrence avec `toAccountId` (compte d’épargne). Le départ est une charge du compte du quotidien (retirée du reste à vivre à sa date, catégorie « Épargne »), l’arrivée crédite le livret (`transferArrivals` dans `lib/budget.ts`, matérialisée et prévue comme les autres échéances). Le formulaire de récurrence propose « Vers un compte d’épargne ».
- Accueil iPhone : avec un livret, la tuile Objectif devient « Épargne » (solde, variation du mois, petite courbe).

## Comprendre et corriger le reste — 27 novembre 2026
- « Pourquoi ce montant ? » (`app/calculation-sheet.tsx`, ouvert en touchant le héros) : paie retenue et fin de période (« Changer » ouvre la récurrence du salaire, ou les Réglages), solde des comptes courants avec la date de dernière comparaison à la banque, charges prévues jusqu’à la paie (5 plus grosses, puis « N autres »), doublons probables surlignés, réserve, total ; puis les vérifications et « Comparer avec le solde de ma banque » (ajustement existant, qui montre l’écart).
- Vérifications (`lib/budget-checks.ts`, `app/budget-checks.tsx`), sur l’accueil (masquées en mode montants cachés), en tête des Récurrences et dans « Pourquoi ce montant ? » :
  - deux récurrences actives du même compte, même sens et rythme, un mot du nom en commun et des montants à 10 % près. « Garder celle-ci » supprime l’autre avec les échéances que Pécule avait enregistrées pour elle (ids `r:règle:date`) : c’est ce qui remet le solde d’aplomb ; les opérations saisies ou importées restent ;
  - une échéance passée enregistrée par Pécule et une opération saisie ou importée qui lui ressemble (même compte et sens, 10 jours d’écart au plus, montant à 3 % dans la même catégorie, ou à 15 % avec un mot du nom en commun). « C’est le même » retire l’échéance automatique, exclut sa date et rattache l’opération réelle à la récurrence ;
  - « Ce ne sont pas des doublons » / « Ce sont deux paiements » : mémorisé dans `settings.dismissedChecks` (200 au plus), plus jamais proposé.

## Accueil modulable — 27 novembre 2026
- Encadrés repliables : les conseils du mois (paie arrivée, fin de période serrée) et les vérifications ont une flèche (`app/fold-button.tsx`). Replié, l’encadré tient en une ligne (titre et chiffre clé). Mémorisé sur l’appareil (`app/use-collapsed.ts`, clé `pecule-collapsed`) avec une signature du contenu : un nouveau conseil ou un autre doublon rouvre l’encadré une fois.
- « Mon accueil » (`app/home-layout-editor.tsx`, `lib/home-layout.ts`) : monter, descendre, retirer, remettre les blocs de l’accueil iPhone (conseils, alertes, vérifications, tuiles, dernières opérations, prévisions, saisie), « Revenir à l’accueil par défaut », « Terminé » enregistre dans `settings.homeLayout` (suit le compte). Entrées : bouton « Modifier l’accueil » en bas, ou appui long sur un bloc (`app/home-block-frame.tsx`, le toucher qui le termine ne déclenche rien d’autre). « Ce qu’il vous reste » reste en haut ; si le reste passe sous zéro, les conseils reviennent même retirés. Sur ordinateur, les blocs retirés (conseils, vérifications, saisie) sont masqués aussi ; l’ordre reste celui des colonnes.

## Premium chaleureux (29 novembre 2026)

Demandée par la propriétaire : moins « IA », plus premium dans l’esprit Apple, professionnel, avec un peu de chaleur et de couleur. Maquettes « D » : https://claude.ai/artifact/7pLfkqRZoFdrv6UVZzGpub. Règles détaillées : `docs/DESIGN.md`.

- Fond gris chaud `#f4f2ee`, surfaces blanches, contrôles gris opaques `#ece8e2`, texte `#1d1b19` / `#655f59`, accent cuivre `#9a5126` (plat). Nuit : `#121110`, surfaces `#1e1c1a`, accent `#e0a57a`.
- Plus de verre, de flou, de taches de couleur ni d’ombres : `app/premium.css`, chargé après `glass.css`, les neutralise.
- Police de l’iPhone (`-apple-system`) pour le texte ; le logo garde Nunito. Grands titres simples avec la date au-dessus ; slogans retirés.
- Palettes Lavande, Menthe, Océan : accents seulement ; « Pêche » devient « Cuivre ».
- Couleur porteuse de sens : icônes de catégorie (glyphe blanc sur sa couleur), cartes de comptes pleines, vert pour l’argent qui rentre.

