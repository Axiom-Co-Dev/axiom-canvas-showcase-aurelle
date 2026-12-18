#!/usr/bin/env node
/**
 * AURELLE — Static site generator.
 * Renders every page as plain HTML from the templates in src/ so the site can be
 * served by any static host with no server-side runtime.
 *
 * Usage: node scripts/build.mjs
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync, transformSync } from 'esbuild';
import { products, projects, journal } from '../src/data.mjs';
import { htmlShell } from '../src/layout.mjs';
import {
  homePage,
  collectionsPage,
  cataloguePage,
  spacesPage,
  storyPage,
  journalPage,
  contactPage,
  notFoundPage,
  creditsPage,
} from '../src/pages.mjs';
import { productPage, projectPage, articlePage } from '../src/detail.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/* ------------------------------------------------------------------ */
/* Styles & script: authored in src/, emitted minified to assets/       */
/* ------------------------------------------------------------------ */

function buildAssets() {
  const css = readFileSync(join(root, 'src/styles.css'), 'utf8');
  const minCss = transformSync(css, { loader: 'css', minify: true }).code;
  writeFileSync(join(root, 'assets/css/styles.css'), minCss);

  // Bundle main.js with the self-hosted Motion engine into one small module.
  buildSync({
    entryPoints: [join(root, 'src/main.js')],
    bundle: true,
    minify: true,
    format: 'esm',
    target: 'es2020',
    outfile: join(root, 'assets/js/main.js'),
    logLevel: 'silent',
  });
}

buildAssets();

/* ------------------------------------------------------------------ */
/* Catalog & client-side search index (embedded in each page)          */
/* ------------------------------------------------------------------ */

const catalog = products.map((p) => ({
  slug: p.slug,
  name: p.name,
  category: p.category,
  collection: p.collection,
  material: p.material,
  price: p.price,
  image: `assets/images/${p.images[0].base}-800.webp`,
  imageAlt: p.images[0].alt,
  url: `products/${p.slug}.html`,
}));

const searchIndex = [
  ...products.map((p) => ({
    type: 'product',
    title: p.name,
    url: `products/${p.slug}.html`,
    category: p.collection === 'furniture' ? 'Furniture' : 'Objects',
    meta: `${p.collectionName} · ${p.material}`,
    text: [p.short, ...p.description, p.material, ...p.finishes, p.category].join(' '),
    image: `assets/images/${p.images[0].base}-800.webp`,
  })),
  ...projects.map((p) => ({
    type: 'space',
    title: p.title,
    url: `spaces/${p.slug}.html`,
    category: 'Spaces',
    meta: `${p.category} · ${p.location} · ${p.year}`,
    text: [p.summary, ...p.description, ...p.approach.map((a) => `${a.label} ${a.text}`)].join(' '),
    image: `assets/images/${p.images[0].base}-800.webp`,
  })),
  ...journal.map((a) => ({
    type: 'journal',
    title: a.title,
    url: `journal/${a.slug}.html`,
    category: 'Journal',
    meta: `${a.category} · ${a.dateDisplay} · ${a.readTime}`,
    text: [a.excerpt, ...a.body, a.category].join(' '),
    image: `assets/images/${a.image}-800.webp`,
  })),
];

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */

const routes = [];

function emit(relPath, props) {
  const html = htmlShell({ ...props, catalog, searchIndex });
  const out = join(root, relPath);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  routes.push(relPath);
}

// Primary pages
emit('index.html', { ...homePage(), intro: true });
emit('collections.html', collectionsPage());
emit('furniture.html', cataloguePage('furniture'));
emit('objects.html', cataloguePage('objects'));
emit('spaces.html', spacesPage());
emit('our-story.html', storyPage());
emit('journal.html', journalPage());
emit('contact.html', contactPage());
emit('credits.html', creditsPage());
emit('404.html', notFoundPage());

// Detail pages
for (const product of products) emit(`products/${product.slug}.html`, productPage(product));
for (const project of projects) emit(`spaces/${project.slug}.html`, projectPage(project));
for (const article of journal) emit(`journal/${article.slug}.html`, articlePage(article));

/* ------------------------------------------------------------------ */
/* robots.txt & sitemap.xml                                            */
/* ------------------------------------------------------------------ */

const SITE = 'https://aurelle.studio/';

writeFileSync(
  join(root, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`
);

const urls = ['', ...routes.filter((r) => r !== '404.html' && r !== 'credits.html')]
  .map((r) => `  <url><loc>${SITE}${r}</loc></url>`)
  .join('\n');

writeFileSync(
  join(root, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
);

console.log(`Built ${routes.length} pages → ${routes.join(', ')}`);
