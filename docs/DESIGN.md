# DESIGN.md — Pécule, « Premium chaleureux »

La référence visuelle de Pécule : la rigueur d’une appli Apple, réchauffée par une touche cuivrée. Les valeurs vivent dans `app/theme.css` (jetons) ; `app/premium.css`, chargé en dernier, retire le verre, le flou et les ombres hérités. Pécule est d’abord une appli iPhone personnelle : on la lit d’une main, au pouce.

## Couleurs (clair)

| Rôle | Jeton | Valeur |
|---|---|---|
| Fond | `--bg` | `#f4f2ee` (gris chaud) |
| Surface (listes, cartes) | `--card`, `--glass-solid` | `#ffffff` |
| Contrôle gris (segments, boutons secondaires) | `--surface-inset`, `--glass-tint` | `#ece8e2` |
| Texte principal | `--ink` | `#1d1b19` |
| Texte secondaire | `--muted` | `#655f59` |
| Filet | `--line` | `#e6e1da` |
| Action, lien, jauge | `--action-*`, `--blue` | Cuivre `#9a5126` (Lavande `#5a3bbf`, Menthe `#1a6b5f`, Océan `#2a55c9`) |
| Texte sur action | `--on-action` | `#ffffff` |
| Argent qui rentre | `--green` | `#1f7a4d` |
| Attention / danger | `--caution-*`, `--danger`, `--error-*` | inchangés |

Sombre (Nuit) : fond noir `#000000`, surfaces `#1c1b1a`, contrôles `#2c2a27`, texte `#f4f1ec` / `#a39d96`, accent `#e0a57a` avec texte `#1d1b19`, vert `#5fc48d`.

Les palettes ne changent que l’accent : le fond gris chaud et les surfaces blanches restent les mêmes. Les dépenses s’affichent en noir, pas en rouge. La couleur n’apparaît que là où elle informe : icône de catégorie (glyphe blanc sur sa couleur), cartes de comptes pleines, couleur propre à chaque objectif.

Règle de contraste (vérifiée par `tests/theme-contrast.test.mjs` et axe dans les e2e) : 4,5:1 pour tout texte, y compris sur les contrôles gris. 3:1 pour les jauges.

## Typographie

- La police de l’iPhone (`-apple-system`, SF Pro) pour tout le texte ; le logo garde Nunito.
- Échelle fixe, définie dans `app/theme.css` et seule utilisée par les feuilles de style :
  `--text-caption` 12 (mentions, badges) · `--text-small` 13 (détails, titres de groupe) · `--text-body` 15 (texte courant) ·
  `--text-row` 17 (lignes de liste, boutons, champs) · `--text-subtitle` 20 (titres de bloc) · `--text-title` 28 (titres, montants moyens) ·
  `--text-large` 34 (grands titres).
- Grands montants, deux tailles fixes, les mêmes sur iPhone et sur ordinateur (pas de `clamp()`) :
  `--text-hero` 44 pour « Ce qu’il vous reste » sur l’accueil ordinateur (`--text-display` 60 sur l’accueil iPhone, centimes en `--text-title`), `--text-amount` 40 pour tous les autres grands montants (saisie d’une opération, fiche, total des comptes, épargne, cartes de comptes, simulateur). Un montant très long passe à `--text-large` (accueil) ou `--text-title` (cartes) pour ne jamais déborder.
  Rien sous 12 px.
  Une nouvelle règle utilise un de ces noms, jamais une taille en px.
- Titres de page simples (« Opérations », « Récurrences ») : pas de slogan.
- Montants : `font-variant-numeric: tabular-nums`, signe moins typographique « − ».
- Pas de libellés en majuscules, sauf les petits titres de groupe au-dessus d’une liste (« AUJOURD’HUI », « CETTE SEMAINE »), comme sur l’iPhone ; phrases en casse normale.

## Formes et espacement

- Arrondis, quatre plus la pastille (aucun arrondi écrit en px hors de `app/theme.css`) : `--radius-s` 8 (icônes, petits éléments) · `--radius-m` 12 (champs, tuiles compactes) · `--radius-l` 16 (cartes, listes groupées) · `--radius-xl` 24 (grandes surfaces, fenêtres du bas) · `--radius-pill` 99 (boutons, pastilles) ; 50 % pour les ronds.
- Grille de 4 px ; marges latérales de 16 px sur iPhone.
- Profondeur : aucune ombre, aucun flou, aucune tache de couleur en fond. Des surfaces blanches sur le gris chaud, et des filets fins à l’intérieur des listes.

## Composants

- **Liste** : une seule carte, lignes séparées par un filet, séparateurs de date en texte 13 px gras ; le total d’un jour n’apparaît que s’il y a plusieurs opérations.
- **Ligne** : icône 36 px, titre 15 px, détail 12 px, montant aligné à droite ; toute la ligne est un bouton (cible ≥ 44 px).
- **Fenêtre du bas** (actions, confirmations) : les actions destructrices y vont, jamais en permanence dans une liste ; une suppression se confirme en nommant l’objet et ses conséquences.
- **Pastilles de filtre** : 44 px de haut, la sélection en contour d’action.
- **Accueil iPhone** (« accueil calme ») : le grand chiffre sans carte, puis des lignes fines (nom, une ligne de détail, un chiffre) au lieu de tuiles.
- **Rangée de catégories** (Opérations) : icônes de catégorie qui défilent sur le côté, la sélection soulignée en noir.
- **Réglages** : une liste groupée façon iPhone. Titre de groupe 13 px gris, lignes de 48 px avec une icône 30 px (glyphe blanc sur couleur), la valeur actuelle à droite et un chevron. Chaque ligne ouvre une sous-page (« ‹ Réglages », grand titre). Les choix sont des lignes cochées, les montants se tapent dans la ligne : tout s’enregistre seul, sans bouton.
- **Jauges** : piste `--surface-inset`, remplissage coloré ≥ 3:1 sur la carte.

## Mobile

- Actions principales dans le tiers bas (bouton +, barre de navigation).
- Champs à 16 px minimum (pas de zoom iOS), marges `env(safe-area-inset-*)`.
- Retour immédiat après une action (pas d’attente visible) ; mouvements réduits si `prefers-reduced-motion`.
