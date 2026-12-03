# Installation (a completer par C au jour 4)

## Prerequis

Node.js 20, PostgreSQL 16, Git.

## Demarrage rapide

```bash
git clone <URL_DU_DEPOT> && cd LaTchopLaLa
npm install                         # racine : husky, prettier

# Base de donnees : creer une base "latchoplala" accessible avec DATABASE_URL

cd backend
cp .env.example .env                # puis renseigner les secrets
npm install
npx prisma migrate dev              # applique les migrations
npm run seed                        # comptes et donnees de demonstration
npm run dev                         # API sur http://localhost:4000

cd ../frontend
npm install
npm run dev                         # interface sur http://localhost:5173
```

## Comptes de demonstration (mot de passe : Password123!)

admin@latchoplala.test, client@latchoplala.test, resto@latchoplala.test, livreur@latchoplala.test
