// FIGE : execute automatiquement tous les prisma/seed/*.seed.js, dans l'ordre alphabetique.
// Chaque fichier exporte par defaut : async function seed(prisma) { ... }
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { prisma } from '../../src/core/prisma.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const files = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.seed.js'))
  .sort();

try {
  for (const file of files) {
    const { default: seed } = await import(pathToFileURL(path.join(dir, file)).href);
    await seed(prisma);
    // eslint-disable-next-line no-console
    console.log(`seed ${file} : ok`);
  }
} finally {
  await prisma.$disconnect();
}
