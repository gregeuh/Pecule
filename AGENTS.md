# Pécule : cible de livraison

- L’utilisateur demande un déploiement Vercel après chaque modification livrée. Après les vérifications, procéder au déploiement sans redemander une confirmation de routine.
- Projet : `gregeuhs-projects/pecule-budget`, site `https://pecule-budget.vercel.app/`.
- La branche `main` contient l’application Next.js, Better Auth et PostgreSQL/Neon déployée sur ce site ; c’est la branche de production Vercel (chaque push sur `main` part en production). Travailler sur une branche dédiée et passer par une pull request pour les changements à risque (schéma de base, sauvegarde, authentification) afin de valider la prévisualisation avant fusion. Préserver les fonctionnalités et les données. La base Sites/Cloudflare d’origine reste accessible dans l’historique Git (commit `f847c10`).
- Utiliser le checkout existant approprié et préserver tout travail local. Vérifier les nouvelles modifications distantes avant de pousser ; ne jamais forcer une mise à jour de branche.
- Si la CLI Vercel n’est pas authentifiée, utiliser l’intégration GitHub/Vercel existante lorsqu’elle peut déployer la branche. Suivre le statut du commit et vérifier le site de production ; une compilation locale ou un push ne suffit pas à déclarer la publication réussie.
- Ne pas imprimer les secrets, modifier les variables de production sans nécessité, ni toucher aux budgets personnels pour les tests. Les identifiants restent dans les paramètres sécurisés du service.
- La CLI Vercel de cette machine utilise `XDG_DATA_HOME=/workspace/.vercel-cli-data VERCEL_TELEMETRY_DISABLED=1` ; vérifier sa connexion avec `vercel whoami` sans lire son fichier d’authentification.
- Les prévisualisations ont des paramètres d’authentification et des tables distincts. Pour publier une version validée, utiliser `vercel redeploy <url-du-deploiement-valide> --environment production --scope gregeuhs-projects`, puis contrôler l’état Ready et l’alias `pecule-budget.vercel.app`. Une simple promotion de preview ne remplace pas cette reconstruction avec les paramètres de production.
- Le parcours connecté peut être vérifié par `npm run test:e2e:connected` selon `tests/e2e/README.md`. Il crée/réutilise uniquement des comptes fictifs avec opt-in explicite ; les identifiants générés ne doivent jamais être affichés ou versionnés. Le consentement Google réel reste distinct de l’ouverture de son fournisseur.

## Travailler avec la personne qui possède Pécule

- Elle n’est pas développeuse et écrit en français : répondre en français simple, sans jargon, et expliquer l’effet visible de chaque changement.
- La tutoyer : elle l’a demandé (« tu peux me tutoyer »).
- Toujours des maquettes avant de construire (« c’est plus visuel ») : un canevas Design cliquable, écrans iPhone 390 × 844, dans le thème Pêche de l’appli. Puis lui demander lesquelles construire.
- Pour chaque changement : branche dédiée, build, tests (`npm test`, typecheck, lint, e2e concernés), captures d’écran, PR, attente de la CI, puis compte rendu en français.
- Ne fusionner une PR que sur un « oui, fusionne la PR N » explicite. Après la fusion : vérifier le statut Vercel du commit, relancer les e2e concernés sur le site en ligne (`PECULE_E2E_BASE_URL=https://pecule-budget.vercel.app`), puis le dire.
- Avant de reprendre un travail en cours, lire `docs/suivi.md` et le mettre à jour en fin de travail.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
