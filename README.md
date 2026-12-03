#LaTchopLaLa

Plateforme web de livraison de repas : clients, restaurants, livreurs, administrateur.
Projet réalisé par @kingrio48, @iram2004 et @jasonkana0.

- Plan de développement et répartition : [`docs/PLAN.md`](docs/PLAN.md)
- Consignes pour les agents IA : [`AGENTS.md`](AGENTS.md)
- Installation : [`docs/installation.md`](docs/installation.md)
- Rapports d'avancement : [`docs/reports/`](docs/reports) (modèle : `TEMPLATE.md`)

## Structure

```
backend/    API Node.js / Express / Prisma (zones A et B)
frontend/   Interface React / Vite / Tailwind (zone C)
docs/       Plan, contrat OpenAPI, rapports, décisions
.github/    CI, CODEOWNERS, modèles de PR et d'issues
```

## Workflow Git
Branches `main` (production) et `develop` (intégration), protégées. Travail sur `feature/<module>-<sujet>`, PR vers `develop`,
1 relecteur minimum, CI verte avant fusion. `git pull --rebase origin develop` chaque matin.
