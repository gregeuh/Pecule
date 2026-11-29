# DESIGN.md — Pécule, thème Pêche

La référence visuelle de Pécule. Les valeurs vivent dans `app/theme.css` (jetons) et `app/glass.css` (surfaces) : ce fichier dit lesquelles utiliser et pourquoi. Pécule est d’abord une appli iPhone personnelle : on la lit d’une main, au pouce.

## Couleurs (Pêche clair)

| Rôle | Jeton | Valeur |
|---|---|---|
| Fond | `--bg` | `#fbeee3` |
| Carte opaque | `--glass-solid` | `#fdf5ee` |
| Texte principal | `--ink` | `#2b2320` |
| Texte secondaire | `--muted` | `#5f4c44` |
| Filet | `--line` | `#ecd9cb` |
| Action (dégradé) | `--action-from` → `--action-to` | `#c2552f` → `#a8441f` |
| Texte sur action | `--on-action` | `#ffffff` |
| Revenu, réussite | `--green` | `#08734e` |
| Attention | `--caution-ink` sur `--caution-bg` | `#714818` sur `#fff0dc` |
| Danger | `--danger`, `--error-ink` sur `--error-bg` | `#aa394e`, `#8e263b` sur `#fff0f2` |

Les palettes Lavande, Menthe, Océan et le thème Nuit redéfinissent les mêmes jetons. Ne jamais écrire une couleur en dur dans un composant : passer par un jeton.

Règle de contraste (vérifiée par `tests/theme-contrast.test.mjs`) : 4,5:1 pour tout texte, y compris le libellé blanc aux deux extrémités du dégradé d’action et au survol. 3:1 pour les jauges et contours qui portent une information.

## Typographie

- Une seule famille : Nunito (`--font-body`), poids 600 à 900.
- Échelle à respecter pour tout nouvel écran : 12 (mentions), 13 (libellés), 15 (texte et lignes de liste), 20 (montants de carte), 24 (titres de page), 38 (« Ce qu’il vous reste »). Rien sous 12 px.
- Montants : `font-variant-numeric: tabular-nums`, signe moins typographique « − ».
- Pas de libellés en majuscules ; phrases en casse normale.

## Formes et espacement

- Arrondis : 99px (boutons, pastilles), 22px (cartes et listes), 14px (blocs internes), 28px (haut des fenêtres du bas).
- Grille de 4 px ; marges latérales de 16 px sur iPhone.
- Profondeur : verre chaud (`--glass-*`) pour les surfaces principales, carte opaque `--glass-solid` pour les listes à lire. Filets fins plutôt qu’ombres lourdes à l’intérieur d’une liste.

## Composants

- **Liste** : une seule carte, lignes séparées par un filet, séparateurs de date en texte 13 px gras ; le total d’un jour n’apparaît que s’il y a plusieurs opérations.
- **Ligne** : icône 36 px, titre 15 px, détail 12 px, montant aligné à droite ; toute la ligne est un bouton (cible ≥ 44 px).
- **Fenêtre du bas** (actions, confirmations) : les actions destructrices y vont, jamais en permanence dans une liste ; une suppression se confirme en nommant l’objet et ses conséquences.
- **Pastilles de filtre** : 44 px de haut, la sélection en contour d’action.
- **Jauges** : piste `--surface-inset`, remplissage coloré ≥ 3:1 sur la carte.

## Mobile

- Actions principales dans le tiers bas (bouton +, barre de navigation).
- Champs à 16 px minimum (pas de zoom iOS), marges `env(safe-area-inset-*)`.
- Retour immédiat après une action (pas d’attente visible) ; mouvements réduits si `prefers-reduced-motion`.
