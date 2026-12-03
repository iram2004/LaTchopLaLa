// FIGE : charge automatiquement chaque src/modules/<nom>/routes.js.
// Ajouter un module = creer son dossier avec un routes.js (aucun fichier central a modifier).
// Chaque routes.js declare ses chemins complets (ex. router.post('/auth/login', ...)).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Router } from 'express';

const dir = path.dirname(fileURLToPath(import.meta.url));
export const apiRouter = Router();

const modules = fs
  .readdirSync(dir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(path.join(dir, d.name, 'routes.js')))
  .map((d) => d.name)
  .sort();

for (const name of modules) {
  const { default: router } = await import(pathToFileURL(path.join(dir, name, 'routes.js')).href);
  apiRouter.use(router);
}
