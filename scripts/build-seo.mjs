/* Fabrique les pages publiques pour Google. Lancé par Netlify à chaque déploiement (`npm run build:seo` en local). */
import { fileURLToPath } from 'node:url';
import { loadSiteData, loadTexts, buildSite, checkSite, writeSite } from './seo/lib.mjs';
import './seo/cv.mjs';
import './seo/lettre.mjs';
import './seo/entreprises.mjs';
import './seo/guides.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const BASE = 'https://xms-creat.fr';

try {
  const pages = buildSite(loadSiteData(root), loadTexts(root));
  checkSite(pages);
  writeSite(root, pages, BASE, new Date().toISOString().slice(0, 10));
  console.log(`${pages.length} pages fabriquées`);
} catch (err) {
  console.error(`Fabrication des pages impossible : ${err.message}`);
  process.exit(1);
}
