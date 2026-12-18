#!/usr/bin/env node
/**
 * AURELLE automated QA suite.
 *
 * Usage:
 *   node scripts/qa.mjs                 # full run (spawns its own static server)
 *   node scripts/qa.mjs --quick         # skip slow sweeps (reduced page/width coverage)
 *   node scripts/qa.mjs --shots         # also capture screenshots at the end
 *   node scripts/qa.mjs --base=URL      # use an already-running server
 *   node scripts/qa.mjs --filter=intro  # only run tests whose name contains substring
 *
 * Exits non-zero when any check fails.
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS_DIR = '/home/ubuntu/.hermes/cache/scratch/opencode/shots';
const AXE_PATH = path.join(ROOT, 'node_modules', 'axe-core', 'axe.min.js');

// ---------------------------------------------------------------- CLI args
let BASE_ARG = process.env.QA_BASE || process.env.BASE_URL || '';
let QUICK = false;
let SHOTS = false;
let FILTER = '';
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--quick') QUICK = true;
  else if (a === '--shots') SHOTS = true;
  else if (a.startsWith('--base=')) BASE_ARG = a.slice('--base='.length);
  else if (a === '--base' && argv[i + 1]) BASE_ARG = argv[++i];
  else if (a.startsWith('--filter=')) FILTER = a.slice('--filter='.length);
  else if (a === '--filter' && argv[i + 1]) FILTER = argv[++i];
  else if (a === '--help' || a === '-h') {
    console.log('Usage: node scripts/qa.mjs [--quick] [--shots] [--base=URL] [--filter=substr]');
    process.exit(0);
  }
}
BASE_ARG = BASE_ARG.replace(/\/+$/, '');

// ---------------------------------------------------------------- helpers
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (actual, expected, msg) => {
  if (actual !== expected) throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
};

function listPages() {
  const out = [];
  for (const f of fs.readdirSync(ROOT).sort()) if (f.endsWith('.html')) out.push(f);
  for (const dir of ['products', 'spaces', 'journal']) {
    const full = path.join(ROOT, dir);
    if (!fs.existsSync(full)) continue;
    for (const f of fs.readdirSync(full).sort()) if (f.endsWith('.html')) out.push(`${dir}/${f}`);
  }
  return out;
}
const ALL_PAGES = listPages();
const REP_PAGES = [
  'index.html', 'collections.html', 'furniture.html', 'objects.html', 'spaces.html',
  'our-story.html', 'journal.html', 'contact.html', 'credits.html', '404.html',
  'products/arlo-lounge-chair.html', 'spaces/coastal-residence.html', 'journal/art-of-living-with-less.html',
];
const DESKTOP = { width: 1440, height: 900 };
const WIDTHS = [320, 375, 414, 768, 1024, 1280, 1440, 1920];

function cleanText(s) { return (s || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); }

// ---------------------------------------------------------------- static server
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
};
function startServer() {
  const rootWithSep = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;
  const server = http.createServer((req, res) => {
    try {
      const u = new URL(req.url, 'http://localhost');
      let rel = decodeURIComponent(u.pathname);
      if (rel.endsWith('/')) rel += 'index.html';
      const filePath = path.resolve(ROOT, '.' + rel);
      if (filePath !== ROOT && !filePath.startsWith(rootWithSep)) {
        res.writeHead(403); res.end('Forbidden'); return;
      }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'no-store',
        });
        if (req.method === 'HEAD') res.end(); else fs.createReadStream(filePath).pipe(res);
      } else {
        const nf = path.join(ROOT, '404.html');
        res.writeHead(404, { 'Content-Type': MIME['.html'] });
        if (fs.existsSync(nf)) fs.createReadStream(nf).pipe(res); else res.end('Not found');
      }
    } catch {
      res.writeHead(500); res.end('Server error');
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

// ---------------------------------------------------------------- Playwright loader
async function loadChromium() {
  let pw;
  try {
    pw = await import('playwright'); // local install, if present
  } catch {
    const globalRoot = execSync('npm root -g', { encoding: 'utf8' }).trim();
    const requireGlobal = createRequire(path.join(globalRoot, 'noop.js'));
    pw = requireGlobal('playwright');
  }
  return pw.chromium || pw.default?.chromium;
}

// ---------------------------------------------------------------- test registry
const tests = [];
function test(name, fn) { tests.push({ name, fn }); }

// ---------------------------------------------------------------- static checks (1 + 7)
function extractRefs(html) {
  const refs = [];
  const tagRe = /<([a-zA-Z][\w-]*)\b([^>]*)>/g;
  let m;
  while ((m = tagRe.exec(html))) {
    const attrs = m[2];
    const attrRe = /\b(href|src|poster|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
    let a;
    while ((a = attrRe.exec(attrs))) {
      const name = a[1].toLowerCase();
      const value = a[2] !== undefined ? a[2] : a[3];
      if (name === 'srcset') {
        for (const part of value.split(',')) {
          const url = part.trim().split(/\s+/)[0];
          if (url) refs.push({ attr: 'srcset', url });
        }
      } else {
        refs.push({ attr: name, url: value });
      }
    }
  }
  return refs;
}
function isIgnorableRef(raw) {
  const u = (raw || '').trim();
  if (!u) return true;
  if (u.startsWith('#')) return true;
  if (/^(mailto:|tel:|data:|javascript:|blob:|about:)/i.test(u)) return true;
  if (/^(https?:)?\/\//i.test(u)) return true;
  if (u.includes('${') || u.includes('{{')) return true;
  return false;
}
function resolveRef(pagePath, raw) {
  let u = raw.trim().split('#')[0].split('?')[0];
  try { u = decodeURIComponent(u); } catch { /* keep raw */ }
  if (!u) return null;
  let combined = u.startsWith('/')
    ? u.slice(1)
    : path.posix.join(path.posix.dirname(pagePath), u);
  combined = path.posix.normalize(combined);
  if (combined === '.' || combined === '' || combined.endsWith('/')) combined = (combined === '.' ? '' : combined) + 'index.html';
  return combined;
}
function refExistsOnDisk(rel) {
  if (rel.startsWith('..')) return false;
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return false;
  const st = fs.statSync(full);
  if (st.isFile()) return true;
  if (st.isDirectory()) return fs.existsSync(path.join(full, 'index.html'));
  return false;
}

test('links/assets: crawl all pages, internal href/src/srcset resolve', () => {
  const broken = [];
  let checked = 0;
  for (const p of ALL_PAGES) {
    const html = fs.readFileSync(path.join(ROOT, p), 'utf8');
    for (const { url } of extractRefs(html)) {
      if (isIgnorableRef(url)) continue;
      const rel = resolveRef(p, url);
      if (!rel) continue;
      checked++;
      if (!refExistsOnDisk(rel)) broken.push(`${p} -> ${url}`);
    }
  }
  assert(ALL_PAGES.length >= 27, `expected at least 27 HTML pages, found ${ALL_PAGES.length}`);
  assert(checked > 0, 'no internal references found');
  if (broken.length) {
    throw new Error(`${broken.length} broken reference(s): ${broken.slice(0, 12).join('; ')}${broken.length > 12 ? ` (+${broken.length - 12} more)` : ''}`);
  }
  return { checked };
});

test('links/assets: every page references styles.css and main.js', () => {
  const problems = [];
  for (const p of ALL_PAGES) {
    const html = fs.readFileSync(path.join(ROOT, p), 'utf8');
    const cssRefs = [...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["']/gi)].map(m => m[1]);
    const jsRefs = [...html.matchAll(/<script\b[^>]*src=["']([^"']+)["']/gi)].map(m => m[1]);
    const css = cssRefs.find(h => /assets\/css\/styles\.css$/.test(h));
    const js = jsRefs.find(h => /assets\/js\/main\.js$/.test(h));
    if (!css) problems.push(`${p}: no styles.css link`);
    else if (!refExistsOnDisk(resolveRef(p, css))) problems.push(`${p}: styles.css link missing on disk`);
    if (!js) problems.push(`${p}: no main.js script`);
    else if (!refExistsOnDisk(resolveRef(p, js))) problems.push(`${p}: main.js missing on disk (${resolveRef(p, js)})`);
  }
  assert(problems.length === 0, problems.slice(0, 8).join('; '));
});

test('links/assets: sitemap.xml URLs map to files, robots.txt exists', () => {
  const smPath = path.join(ROOT, 'sitemap.xml');
  assert(fs.existsSync(smPath), 'sitemap.xml does not exist');
  const sm = fs.readFileSync(smPath, 'utf8');
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());
  assert(locs.length > 0, 'sitemap.xml has no <loc> entries');
  const missing = [];
  for (const loc of locs) {
    let pathname;
    try { pathname = new URL(loc).pathname; } catch { missing.push(`${loc} (invalid URL)`); continue; }
    let rel = pathname.replace(/^\/+/, '');
    if (!rel || rel.endsWith('/')) rel += 'index.html';
    if (!refExistsOnDisk(rel)) missing.push(`${loc} -> ${rel}`);
  }
  assert(missing.length === 0, `sitemap URLs missing on disk: ${missing.join('; ')}`);
  const robots = path.join(ROOT, 'robots.txt');
  assert(fs.existsSync(robots) && fs.statSync(robots).isFile(), 'robots.txt does not exist');
  assert(fs.readFileSync(robots, 'utf8').trim().length > 0, 'robots.txt is empty');
});

test('markup: html[data-root] present and embedded JSON scripts parse', () => {
  const problems = [];
  for (const p of ALL_PAGES) {
    const html = fs.readFileSync(path.join(ROOT, p), 'utf8');
    const htmlTag = (html.match(/<html\b[^>]*>/i) || [''])[0];
    if (!/\bdata-root\b/.test(htmlTag)) problems.push(`${p}: html missing data-root`);
    const re = /<script\b[^>]*type=["']application\/(?:ld\+)?json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let m;
    let count = 0;
    while ((m = re.exec(html))) {
      count++;
      try { JSON.parse(m[1]); } catch (e) { problems.push(`${p}: JSON script #${count} invalid (${e.message})`); }
    }
    if (count === 0) problems.push(`${p}: no embedded JSON scripts found`);
  }
  assert(problems.length === 0, problems.slice(0, 8).join('; '));
});

// ---------------------------------------------------------------- browser globals
let browser = null;
let BASE = '';
let axeSource = '';
const serverRef = { current: null };

async function newPage(opts = {}) {
  const { viewport = DESKTOP, skipIntro = true, reducedMotion, initScript } = opts;
  const context = await browser.newContext({
    viewport,
    reducedMotion: reducedMotion || 'no-preference',
  });
  if (skipIntro) {
    await context.addInitScript(() => {
      try { if (!sessionStorage.getItem('aurelle.introSeen')) sessionStorage.setItem('aurelle.introSeen', '1'); } catch { /* ignore */ }
    });
  }
  if (initScript) await context.addInitScript(initScript);
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.setDefaultNavigationTimeout(20000);
  return { context, page };
}
async function withPage(opts, fn) {
  const { context, page } = await newPage(opts);
  try { return await fn({ context, page }); } finally { await context.close().catch(() => {}); }
}
function urlFor(p) { return `${BASE}/${String(p).replace(/^\/+/, '')}`; }
async function open(page, p, settle = 250) {
  await page.goto(urlFor(p), { waitUntil: 'load', timeout: 20000 });
  if (settle) await page.waitForTimeout(settle);
}
async function until(page, label, fn, arg = null, timeout = 3500) {
  try {
    await page.waitForFunction(fn, arg, { timeout, polling: 50 });
  } catch {
    throw new Error(`timed out after ${timeout}ms waiting for: ${label}`);
  }
}
async function txt(page, selector) {
  return cleanText(await page.locator(selector).first().evaluate(el => el.textContent || ''));
}
async function firstLocator(page, selectors, timeout = 3000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    for (const sel of selectors) {
      const loc = page.locator(sel).first();
      if (await loc.count() && await loc.isVisible().catch(() => false)) return loc;
    }
    await page.waitForTimeout(80);
  }
  throw new Error(`none of selectors appeared: ${selectors.join(' | ')}`);
}
const DIALOG_OPEN = (id) => { const d = document.querySelector(id); return !!d && (d.open === true || d.hasAttribute('open')); };

// ---------------------------------------------------------------- 2. console / errors
const consolePages = QUICK
  ? ['index.html', 'furniture.html', 'products/arlo-lounge-chair.html', 'journal.html', 'contact.html']
  : ALL_PAGES;
for (const p of consolePages) {
  test(`console: ${p}`, async () => {
    const context = await browser.newContext({ viewport: DESKTOP });
    const page = await context.newPage();
    const errors = new Set();
    page.on('console', m => { if (m.type() === 'error') errors.add(`console: ${cleanText(m.text()).slice(0, 220)}`); });
    page.on('pageerror', e => errors.add(`pageerror: ${String(e.message || e).slice(0, 220)}`));
    page.on('requestfailed', r => {
      if (r.url().startsWith(BASE)) {
        errors.add(`requestfailed: ${new URL(r.url()).pathname} ${r.failure()?.errorText || ''}`);
      }
    });
    page.on('response', r => {
      if (r.url().startsWith(BASE) && r.status() >= 400) {
        errors.add(`http ${r.status()}: ${new URL(r.url()).pathname}`);
      }
    });
    try {
      await page.goto(urlFor(p), { waitUntil: 'load', timeout: 20000 });
      await page.waitForTimeout(800);
    } finally { await context.close().catch(() => {}); }
    assert(errors.size === 0, [...errors].slice(0, 6).join(' | '));
  });
}

// ---------------------------------------------------------------- 3. horizontal overflow
const overflowPages = QUICK ? ['index.html', 'furniture.html', 'products/arlo-lounge-chair.html'] : REP_PAGES;
const overflowWidths = QUICK ? [390, 1440] : WIDTHS;
for (const p of overflowPages) {
  test(`overflow: ${p}`, async () => withPage({ skipIntro: true }, async ({ page }) => {
    const failures = [];
    for (const width of overflowWidths) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, p, 350);
      const info = await page.evaluate(() => {
        const sw = document.documentElement.scrollWidth;
        const iw = window.innerWidth;
        const offenders = [];
        if (sw > iw + 1) {
          for (const el of document.querySelectorAll('body *')) {
            const cs = getComputedStyle(el);
            if (cs.position === 'fixed' || el.closest('.visually-hidden, .skip-link, dialog, [hidden]')) continue;
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.height > 0 && r.right > iw + 1) {
              const cls = typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
              offenders.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls}@${Math.round(r.right)}`);
              if (offenders.length >= 3) break;
            }
          }
        }
        return { sw, iw, offenders };
      });
      if (info.sw > info.iw + 1) {
        failures.push(`${width}px(scrollWidth ${info.sw} > ${info.iw}${info.offenders.length ? '; ' + info.offenders.join(', ') : ''})`);
      }
    }
    assert(failures.length === 0, `horizontal overflow at: ${failures.join(', ')}`);
  }));
}

// ---------------------------------------------------------------- 4. axe accessibility
async function runAxe(page) {
  await page.addScriptTag({ content: axeSource });
  const res = await page.evaluate(async () => {
    return await window.axe.run(document, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
    });
  });
  return (res.violations || []).filter(v => v.impact === 'serious' || v.impact === 'critical');
}
function fmtViolations(vs) {
  return vs.map(v => {
    const targets = v.nodes.slice(0, 3).map(n => n.target.join(' ')).join('; ');
    return `${v.id}[${v.impact}] ${v.nodes.length} node(s): ${targets}`;
  }).join(' | ');
}
const axePages = QUICK
  ? ['index.html', 'furniture.html', 'products/arlo-lounge-chair.html', 'contact.html']
  : ALL_PAGES;
for (const p of axePages) {
  test(`axe: ${p}`, async () => withPage({ skipIntro: true }, async ({ page }) => {
    await open(page, p, 300);
    const vs = await runAxe(page);
    assert(vs.length === 0, `${vs.reduce((n, v) => n + v.nodes.length, 0)} serious/critical issue(s): ${fmtViolations(vs)}`);
  }));
}

test('axe overlay: search dialog open', async () => withPage({ skipIntro: true }, async ({ page }) => {
  await open(page, 'index.html');
  await page.locator('[data-search-open]').first().click();
  await until(page, 'search dialog open', DIALOG_OPEN, '#search-dialog');
  await page.waitForTimeout(350);
  const vs = await runAxe(page);
  assert(vs.length === 0, `serious/critical axe issues: ${fmtViolations(vs)}`);
}));

test('axe overlay: bag drawer open after adding item', async () => withPage({ skipIntro: true }, async ({ page }) => {
  await open(page, 'products/arlo-lounge-chair.html');
  await page.locator('[data-product-form] button[type="submit"]').first().click();
  await until(page, 'bag dialog open', DIALOG_OPEN, '#bag-dialog');
  await page.waitForTimeout(350);
  const vs = await runAxe(page);
  assert(vs.length === 0, `serious/critical axe issues: ${fmtViolations(vs)}`);
}));

test('axe overlay: mobile menu dialog open', async () => withPage({ skipIntro: true, viewport: { width: 390, height: 844 } }, async ({ page }) => {
  await open(page, 'index.html');
  await page.locator('[data-menu-open]').first().click();
  await until(page, 'menu dialog open', DIALOG_OPEN, '#menu-dialog');
  await page.waitForTimeout(350);
  const vs = await runAxe(page);
  assert(vs.length === 0, `serious/critical axe issues: ${fmtViolations(vs)}`);
}));

// ---------------------------------------------------------------- 5. intro / preloader
test('intro: fresh load shows intro, clears within 3.2s, sets sessionStorage', async () => {
  const context = await browser.newContext({ viewport: DESKTOP });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  try {
    const t0 = Date.now();
    await page.goto(urlFor('index.html'), { waitUntil: 'domcontentloaded', timeout: 15000 });
    const hasPending = await page.evaluate(() => document.documentElement.classList.contains('intro-pending'));
    assert(hasPending, 'html.intro-pending not present initially on fresh load');
    const intro = page.locator('#intro, .intro').first();
    await intro.waitFor({ state: 'visible', timeout: 800 }).catch(() => {
      throw new Error('intro element not visible on fresh load');
    });
    const remaining = Math.max(150, 3250 - (Date.now() - t0));
    await until(page, 'intro-pending removed and sessionStorage set', () => {
      return !document.documentElement.classList.contains('intro-pending')
        && sessionStorage.getItem('aurelle.introSeen') === '1';
    }, null, remaining);
    const elapsed = Date.now() - t0;
    assert(elapsed <= 3300, `intro took ${elapsed}ms to finish (limit 3200ms)`);
    // Reload in same context/tab: must not replay the intro
    await page.reload({ waitUntil: 'load', timeout: 15000 });
    await page.waitForTimeout(350);
    const after = await page.evaluate(() => ({
      pending: document.documentElement.classList.contains('intro-pending'),
      visible: (() => {
        const el = document.querySelector('#intro, .intro');
        if (!el) return false;
        const cs = getComputedStyle(el);
        return !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
      })(),
    }));
    assert(!after.pending, 'intro-pending reappeared after reload in same session');
    assert(!after.visible, 'intro visible again after reload in same session');
  } finally { await context.close().catch(() => {}); }
});

test('intro: reduced-motion context skips intro', async () => {
  const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: 'reduce' });
  const page = await context.newPage();
  try {
    await page.goto(urlFor('index.html'), { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForTimeout(350);
    const state = await page.evaluate(() => ({
      pending: document.documentElement.classList.contains('intro-pending'),
      visible: (() => {
        const el = document.querySelector('#intro, .intro');
        if (!el || el.hidden) return false;
        const cs = getComputedStyle(el);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
      })(),
    }));
    assert(!state.pending, 'intro-pending present with prefers-reduced-motion: reduce');
    assert(!state.visible, 'intro visible with prefers-reduced-motion: reduce');
  } finally { await context.close().catch(() => {}); }
});

test('intro: skip button removes intro-pending quickly', async () => {
  const context = await browser.newContext({ viewport: DESKTOP });
  const page = await context.newPage();
  try {
    await page.goto(urlFor('index.html'), { waitUntil: 'domcontentloaded', timeout: 15000 });
    const skip = page.locator('[data-intro-skip]').first();
    let visible = false;
    try { await skip.waitFor({ state: 'visible', timeout: 500 }); visible = true; } catch { /* not visible */ }
    assert(visible, '[data-intro-skip] not visible within first 500ms');
    await skip.click({ timeout: 1500 });
    const tClick = Date.now();
    await until(page, 'intro-pending removed after skip click', () => {
      return !document.documentElement.classList.contains('intro-pending');
    }, null, 1000);
    const elapsed = Date.now() - tClick;
    assert(elapsed <= 1000, `intro-pending still present ${elapsed}ms after skip click`);
  } finally { await context.close().catch(() => {}); }
});

// ---------------------------------------------------------------- 6. interactions
test('menu: mobile dialog opens and Escape closes', async () => withPage({ viewport: { width: 390, height: 844 } }, async ({ page }) => {
  await open(page, 'index.html');
  await page.locator('[data-menu-open]').first().click();
  await until(page, 'menu dialog opens', DIALOG_OPEN, '#menu-dialog', 2500);
  await page.keyboard.press('Escape');
  await until(page, 'menu dialog closes on Escape', () => {
    const d = document.querySelector('#menu-dialog');
    return !d || (!d.open && !d.hasAttribute('open'));
  }, null, 2500);
}));

test('search: finds arlo, shows empty state for nonsense', async () => withPage({}, async ({ page }) => {
  await open(page, 'index.html');
  await page.locator('[data-search-open]').first().click();
  await until(page, 'search dialog opens', DIALOG_OPEN, '#search-dialog', 2500);
  const input = page.locator('[data-search-input]').first();
  await input.fill('arlo');
  await until(page, 'search results contain Arlo chair link', () => {
    const res = document.querySelector('[data-search-results]');
    if (!res || res.hidden) return false;
    const a = res.querySelector('a[href*="products/arlo-lounge-chair.html"]');
    return !!a && a.getBoundingClientRect().height > 0;
  }, null, 3000);
  await input.fill('zzzzzz');
  await until(page, 'search empty state appears', () => {
    const d = document.querySelector('#search-dialog');
    if (!d) return false;
    const vis = el => !!el && !el.hidden && getComputedStyle(el).display !== 'none'
      && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
    const explicit = d.querySelector('[data-search-empty], .search-empty, .search-results__empty, .search-no-results');
    if (vis(explicit) && clean(explicit.textContent).length > 0) return true;
    const res = d.querySelector('[data-search-results]');
    function clean(s) { return (s || '').replace(/\s+/g, ' ').trim(); }
    if (!vis(res)) return false;
    const hasLink = !!res.querySelector('a[href*=".html"]');
    const text = clean(res.textContent);
    return !hasLink && /no (results|matches|pieces|articles)|nothing (found|matched)|couldn['’]?t find|could not find|0 results|ingen/i.test(text);
  }, null, 3000);
}));

test('search: suggestion chip shows results and close button closes', async () => withPage({}, async ({ page }) => {
  await open(page, 'index.html');
  await page.locator('[data-search-open]').first().click();
  await until(page, 'search dialog opens', DIALOG_OPEN, '#search-dialog', 2500);
  await page.locator('[data-search-suggestion]').first().click();
  await until(page, 'results appear after suggestion chip', () => {
    const res = document.querySelector('[data-search-results]');
    if (!res || res.hidden) return false;
    const a = res.querySelector('a[href*=".html"]');
    return !!a && a.getBoundingClientRect().height > 0;
  }, null, 3000);
  await page.locator('[data-search-close]').first().click();
  await until(page, 'search dialog closes', () => {
    const d = document.querySelector('#search-dialog');
    return !d || (!d.open && !d.hasAttribute('open'));
  }, null, 2500);
}));

test('favourites: toggle, drawer, persist after reload, untoggle', async () => withPage({}, async ({ page }) => {
  await open(page, 'furniture.html');
  const toggle = page.locator('[data-fav-toggle]').first();
  await toggle.click();
  await until(page, 'fav toggle aria-pressed=true', () => {
    return document.querySelector('[data-fav-toggle]')?.getAttribute('aria-pressed') === 'true';
  }, null, 2500);
  await until(page, 'fav count visible with 1', () => {
    const c = document.querySelector('[data-fav-count]');
    if (!c || c.hidden || getComputedStyle(c).display === 'none') return false;
    return (c.textContent || '').trim() === '1';
  }, null, 2500);
  await page.locator('[data-favourites-open]').first().click();
  await until(page, 'favourites dialog opens', DIALOG_OPEN, '#favourites-dialog', 2500);
  await until(page, 'favourites list contains item link', () => {
    const list = document.querySelector('[data-fav-list]');
    return !!list && !!list.querySelector('a[href*="arlo-lounge-chair"]');
  }, null, 2500);
  await page.reload({ waitUntil: 'load' });
  await until(page, 'favourites persist after reload', () => {
    const c = document.querySelector('[data-fav-count]');
    const first = document.querySelector('[data-fav-toggle]');
    const countOk = c && !c.hidden && getComputedStyle(c).display !== 'none' && (c.textContent || '').trim() === '1';
    return first?.getAttribute('aria-pressed') === 'true' && countOk;
  }, null, 3000);
  await page.locator('[data-fav-toggle]').first().click();
  await until(page, 'fav untoggled, count hidden/0', () => {
    const c = document.querySelector('[data-fav-count]');
    const first = document.querySelector('[data-fav-toggle]');
    if (first?.getAttribute('aria-pressed') !== 'false') return false;
    if (!c) return false;
    const hidden = c.hidden || getComputedStyle(c).display === 'none' || c.offsetParent === null;
    const t = (c.textContent || '').trim();
    return hidden && (t === '' || t === '0');
  }, null, 2500);
}));

test('bag: add finish+qty, update qty, remove, empty after reload', async () => withPage({}, async ({ page }) => {
  await open(page, 'products/arlo-lounge-chair.html');
  const finishes = page.locator('input[name="finish"]');
  const finishInput = finishes.nth(1);
  const expectedFinish = await finishInput.getAttribute('value');
  await finishInput.check();
  await page.locator('[data-product-form] [data-qty-inc]').first().click();
  await until(page, 'product qty becomes 2', () => {
    const i = document.querySelector('[data-product-form] [data-qty-input]');
    return i && i.value === '2';
  }, null, 2000);
  await page.locator('[data-product-form] button[type="submit"]').first().click();
  await until(page, 'bag dialog opens after add', DIALOG_OPEN, '#bag-dialog', 2500);
  await until(page, 'bag count 2 and subtotal €4,900', () => {
    const c = document.querySelector('[data-bag-count]');
    const s = document.querySelector('[data-bag-subtotal]');
    const countOk = c && (c.textContent || '').trim() === '2';
    const subOk = s && (s.textContent || '').replace(/\s/g, '').includes('€4,900');
    return countOk && subOk;
  }, null, 2500);
  const listText = cleanText(await page.locator('[data-bag-list]').first().textContent());
  assert(listText.includes(expectedFinish), `bag row missing second finish "${expectedFinish}" (got: ${listText.slice(0, 120)})`);
  const incBtn = await firstLocator(page, [
    '[data-bag-list] [data-qty-inc]', '[data-bag-list] [data-bag-inc]', '[data-bag-list] [data-bag-increase]',
    '[data-bag-list] button[aria-label*="Increase" i]', '[data-bag-inc]',
  ]);
  await incBtn.click();
  await until(page, 'bag qty 3 and subtotal €7,350', () => {
    const c = document.querySelector('[data-bag-count]');
    const s = document.querySelector('[data-bag-subtotal]');
    const countOk = c && (c.textContent || '').trim() === '3';
    const subOk = s && (s.textContent || '').replace(/\s/g, '').includes('€7,350');
    return countOk && subOk;
  }, null, 2500);
  const removeBtn = await firstLocator(page, [
    '[data-bag-list] [data-bag-remove]', '[data-bag-list] [data-bag-remove-item]', '[data-bag-list] [data-remove]',
    '[data-bag-list] [data-bag-remove-btn]', '[data-bag-list] button[aria-label*="Remove" i]',
    '[data-bag-list] button[aria-label*="Delete" i]', '[data-bag-remove]',
  ]);
  await removeBtn.click();
  await until(page, 'bag empty, total row hidden, count hidden/0', () => {
    const c = document.querySelector('[data-bag-count]');
    const total = document.querySelector('[data-bag-total-row]');
    const list = document.querySelector('[data-bag-list]');
    const totalHidden = !total || total.hidden || getComputedStyle(total).display === 'none' || total.offsetParent === null;
    const countHidden = !c || c.hidden || getComputedStyle(c).display === 'none' || c.offsetParent === null
      || ['', '0'].includes((c.textContent || '').trim());
    const emptyEl = list && list.querySelector('[data-bag-empty], .bag-empty, .drawer-empty');
    const emptyVisible = !!emptyEl && !emptyEl.hidden && emptyEl.getBoundingClientRect().height > 0
      && (emptyEl.textContent || '').replace(/\s+/g, ' ').trim().length > 0;
    const text = (list?.textContent || '').replace(/\s+/g, ' ').trim();
    const emptyText = /empty|no (pieces|items)|nothing|0 (pieces|items)/i.test(text)
      || (text === '' && !list?.querySelector('a, button, img'));
    const rowsGone = !list || !list.querySelector('[data-bag-remove], [data-bag-remove-item], [data-remove], a[href*="products/"]');
    return totalHidden && countHidden && rowsGone && (emptyVisible || emptyText);
  }, null, 2500);
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(300);
  await page.locator('[data-bag-open]').first().click();
  await until(page, 'bag dialog opens after reload', DIALOG_OPEN, '#bag-dialog', 2500);
  const persisted = await page.evaluate(() => {
    const c = document.querySelector('[data-bag-count]');
    const total = document.querySelector('[data-bag-total-row]');
    const list = document.querySelector('[data-bag-list]');
    const countEmpty = !c || c.hidden || ['', '0'].includes((c.textContent || '').trim());
    const totalHidden = !total || total.hidden || total.offsetParent === null;
    const rowsGone = !list || !list.querySelector('[data-bag-remove], a[href*="products/"]');
    return { countEmpty, totalHidden, rowsGone };
  });
  assert(persisted.countEmpty && persisted.totalHidden && persisted.rowsGone,
    `bag not empty after reload: ${JSON.stringify(persisted)}`);
}));

test('gallery: clicking second thumb swaps main image and active state', async () => withPage({}, async ({ page }) => {
  await open(page, 'products/arlo-lounge-chair.html');
  const thumbs = page.locator('[data-gallery-thumb]');
  assert(await thumbs.count() >= 2, 'expected at least 2 gallery thumbs');
  const second = thumbs.nth(1);
  const dataSrc = await second.getAttribute('data-src') || '';
  const stem = path.posix.basename(dataSrc).replace(/-\d+(?=\.\w+$)/, '').replace(/\.\w+$/, '');
  assert(stem.length > 0, `could not derive image base from data-src="${dataSrc}"`);
  await second.click();
  await until(page, 'main gallery image updated to second image', (base) => {
    const main = document.querySelector('[data-gallery-main]');
    const src = main ? (main.getAttribute('src') || '') + ' ' + (main.currentSrc || '') : '';
    const thumb = document.querySelectorAll('[data-gallery-thumb]')[1];
    return src.includes(base)
      && !!thumb && thumb.classList.contains('is-active') && thumb.getAttribute('aria-pressed') === 'true';
  }, stem, 2500);
}));

test('currency: USD conversion, persistence, back to EUR', async () => withPage({}, async ({ page }) => {
  await open(page, 'furniture.html');
  const select = page.locator('[data-currency-select]').first();
  await select.scrollIntoViewIfNeeded();
  await select.selectOption('USD');
  await until(page, 'price shows USD', () => {
    const p = document.querySelector('[data-price]');
    const t = (p?.textContent || '').trim();
    return t.includes('$') && !t.includes('€') && /^(US)?\$/.test(t.replace(/\s+/g, ''));
  }, null, 2500);
  await page.reload({ waitUntil: 'load' });
  await until(page, 'USD persisted after reload', () => {
    const sel = document.querySelector('[data-currency-select]');
    const p = document.querySelector('[data-price]');
    const t = (p?.textContent || '').trim();
    return sel?.value === 'USD' && t.includes('$') && !t.includes('€');
  }, null, 3000);
  const sel2 = page.locator('[data-currency-select]').first();
  await sel2.scrollIntoViewIfNeeded();
  await sel2.selectOption('EUR');
  await until(page, 'price shows EUR again', () => {
    const p = document.querySelector('[data-price]');
    const t = (p?.textContent || '').trim();
    return t.includes('€') && !t.includes('$');
  }, null, 2500);
}));

test('language: da applies lang + Møbler, persists, resets to en', async () => withPage({}, async ({ page }) => {
  await open(page, 'furniture.html');
  const sel = page.locator('[data-language-select]').first();
  await sel.scrollIntoViewIfNeeded();
  await sel.selectOption('da');
  await until(page, 'Danish applied (lang=da, nav Møbler, localStorage)', () => {
    const link = document.querySelector('.site-header__nav a[data-i18n="nav.furniture"]');
    let stored = null;
    try { stored = localStorage.getItem('aurelle.lang'); } catch { /* ignore */ }
    return document.documentElement.lang === 'da'
      && !!link && (link.textContent || '').trim() === 'Møbler'
      && stored === 'da';
  }, null, 3000);
  await page.reload({ waitUntil: 'load' });
  await until(page, 'Danish persisted after reload', () => {
    const link = document.querySelector('.site-header__nav a[data-i18n="nav.furniture"]');
    return document.documentElement.lang === 'da'
      && !!link && (link.textContent || '').trim() === 'Møbler';
  }, null, 3000);
  const sel2 = page.locator('[data-language-select]').first();
  await sel2.scrollIntoViewIfNeeded();
  await sel2.selectOption('en');
  await until(page, 'English restored', () => {
    const link = document.querySelector('.site-header__nav a[data-i18n="nav.furniture"]');
    return document.documentElement.lang === 'en'
      && !!link && (link.textContent || '').trim() === 'Furniture';
  }, null, 3000);
}));

async function testCatalogue(page, pagePath, cardSel, btnSel, countSel, opts = {}) {
  await open(page, pagePath);
  const cards = page.locator(cardSel);
  const allCount = await cards.count();
  assert(allCount > 0, `no cards found with ${cardSel}`);
  const allVisible = await page.locator(`${cardSel}:not([hidden])`).count();
  assert(allVisible === allCount, `initial visible cards ${allVisible} != ${allCount}`);
  const chip = await page.evaluate((sel) => {
    const btns = [...document.querySelectorAll(sel)];
    const b = btns.find(el => (el.getAttribute(sel.includes('article') ? 'data-article-filter-btn' : 'data-filter-btn') || '').toLowerCase() !== 'all');
    return b ? (b.getAttribute('data-article-filter-btn') || b.getAttribute('data-filter-btn')) : null;
  }, btnSel);
  assert(chip, `no non-All filter chip for ${btnSel}`);
  const expected = await page.evaluate(({ cardSel, chip, excludeWithin }) => {
    const exclude = excludeWithin ? document.querySelector(excludeWithin) : null;
    return [...document.querySelectorAll(cardSel)].filter(el => {
      if (exclude && exclude.contains(el)) return false;
      return (el.getAttribute('data-category') || '').toLowerCase() === chip.toLowerCase();
    }).length;
  }, { cardSel, chip, excludeWithin: opts.excludeWithin || null });
  assert(expected > 0, `no ${cardSel} cards with category "${chip}"`);
  await page.locator(`${btnSel}`).filter({ hasText: new RegExp(`^\\s*${chip.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).first().click();
  await until(page, `filter "${chip}" shows ${expected} cards and updates count`, ({ cardSel, countSel, expected }) => {
    const visible = [...document.querySelectorAll(cardSel)].filter(el => !el.hidden);
    if (visible.length !== expected) return false;
    if (visible.some(el => getComputedStyle(el).display === 'none')) return false;
    const c = document.querySelector(countSel);
    return !!c && (c.textContent || '').trim() === String(expected);
  }, { cardSel, countSel, expected }, 2500);
  const allChip = page.locator(btnSel).filter({ hasText: /^\s*All\s*$/ }).first();
  await allChip.click();
  await until(page, 'All filter restores all cards', ({ cardSel, countSel, allCount }) => {
    const visible = [...document.querySelectorAll(cardSel)].filter(el => !el.hidden && getComputedStyle(el).display !== 'none');
    const c = document.querySelector(countSel);
    return visible.length === allCount && !!c && (c.textContent || '').trim() === String(allCount);
  }, { cardSel, countSel, allCount }, 2500);
}

test('catalogue: furniture filter and count update, All restores', async () => withPage({}, async ({ page }) => {
  await testCatalogue(page, 'furniture.html', '[data-product-card]', '[data-filter-btn]', '[data-filter-count]');
}));

test('catalogue: objects filter and count update, All restores', async () => withPage({}, async ({ page }) => {
  await testCatalogue(page, 'objects.html', '[data-product-card]', '[data-filter-btn]', '[data-filter-count]');
}));

test('journal: category filter updates visible cards and count, All restores', async () => withPage({}, async ({ page }) => {
  await open(page, 'journal.html');
  const state = () => page.evaluate(() => {
    const featured = document.querySelector('[data-journal-featured]');
    const count = document.querySelector('[data-article-count]');
    const grid = [...document.querySelectorAll('[data-article-grid] [data-article-card]')];
    const visible = grid.filter((el) => {
      if (el.hidden || getComputedStyle(el).display === 'none') return false;
      return true;
    });
    return {
      featuredHidden: !!featured && featured.hidden,
      count: (count?.textContent || '').trim(),
      visibleTotal: visible.length + (featured && !featured.hidden ? 1 : 0),
      visibleGrid: visible.length,
      visibleCategories: visible.map((el) => el.dataset.category),
      dupVisible: !!document.querySelector('.article-card--dup') && !document.querySelector('.article-card--dup').hidden && getComputedStyle(document.querySelector('.article-card--dup')).display !== 'none',
    };
  });
  // All: featured shown, duplicate card hidden, 6 articles visible in total.
  const initial = await state();
  assert(initial.featuredHidden === false, 'featured article should be visible for All');
  assert(initial.dupVisible === false, 'duplicate card should be hidden for All');
  assert(initial.visibleTotal === 6, `All should show 6 articles (featured + 5), got ${initial.visibleTotal}`);
  assert(initial.count === '6', `All count should be 6, got "${initial.count}"`);

  const chips = await page.evaluate(() =>
    [...document.querySelectorAll('[data-article-filter-btn]')].map((b) => b.dataset.articleFilterBtn)
  );
  for (const cat of chips.filter((c) => c !== 'All')) {
    await page.locator('[data-article-filter-btn]').filter({ hasText: new RegExp(`^\\s*${cat}\\s*$`) }).first().click();
    await until(page, `journal filter "${cat}"`, ({ cat }) => {
      const featured = document.querySelector('[data-journal-featured]');
      const count = document.querySelector('[data-article-count]');
      const grid = [...document.querySelectorAll('[data-article-grid] [data-article-card]')];
      const visible = grid.filter((el) => !el.hidden && getComputedStyle(el).display !== 'none');
      const expected = grid.filter((el) => el.dataset.category === cat).length;
      return !!featured && featured.hidden && visible.length === expected
        && visible.every((el) => el.dataset.category === cat)
        && (count?.textContent || '').trim() === String(expected);
    }, { cat }, 2500);
    const s = await state();
    if (cat === 'Lifestyle') {
      assert(s.dupVisible, 'Lifestyle filter should reveal the duplicated featured card in the grid');
    }
  }

  await page.locator('[data-article-filter-btn]').filter({ hasText: /^\s*All\s*$/ }).first().click();
  await until(page, 'journal All restores', () => {
    const featured = document.querySelector('[data-journal-featured]');
    const count = document.querySelector('[data-article-count]');
    const dup = document.querySelector('.article-card--dup');
    const grid = [...document.querySelectorAll('[data-article-grid] [data-article-card]')];
    const visible = grid.filter((el) => !el.hidden && getComputedStyle(el).display !== 'none');
    return !!featured && !featured.hidden && !!dup && dup.hidden
      && visible.length === 5 && (count?.textContent || '').trim() === '6';
  }, null, 2500);
}));

const panelOpenInPage = ({ sel, idx }) => {
  const triggers = [...document.querySelectorAll(sel)];
  const t = triggers[idx];
  if (!t) return { ok: false, why: `trigger #${idx} missing` };
  const expanded = t.getAttribute('aria-expanded');
  const id = t.getAttribute('aria-controls');
  const panel = id ? document.getElementById(id) : null;
  if (!panel) return { ok: false, why: `panel for trigger #${idx} missing (aria-controls=${id})` };
  const cs = getComputedStyle(panel);
  const visible = !panel.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && panel.getBoundingClientRect().height > 0;
  return { ok: expanded === 'true' && visible, expanded, visible, hidden: panel.hidden };
};

test('product accordion: opening second keeps first open', async () => withPage({}, async ({ page }) => {
  await open(page, 'products/arlo-lounge-chair.html');
  const triggerSel = '[data-accordion]:not([data-accordion-single]) [data-accordion-trigger]';
  const triggers = page.locator(triggerSel);
  assert(await triggers.count() >= 2, 'product page needs at least 2 accordion triggers');
  const firstOpen = await page.evaluate(panelOpenInPage, { sel: triggerSel, idx: 0 });
  assert(firstOpen.ok, `first accordion trigger should start open (${JSON.stringify(firstOpen)})`);
  const second = triggers.nth(1);
  await second.click();
  await until(page, 'second accordion trigger expanded and panel visible', ({ sel }) => {
    const t = document.querySelectorAll(sel)[1];
    if (!t || t.getAttribute('aria-expanded') !== 'true') return false;
    const p = document.getElementById(t.getAttribute('aria-controls') || '');
    if (!p) return false;
    const cs = getComputedStyle(p);
    return !p.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && p.getBoundingClientRect().height > 0;
  }, { sel: triggerSel }, 2500);
  const after = await page.evaluate(({ sel }) => {
    const triggers = [...document.querySelectorAll(sel)];
    const read = i => {
      const t = triggers[i];
      const p = document.getElementById(t?.getAttribute('aria-controls') || '');
      const cs = p ? getComputedStyle(p) : null;
      return {
        expanded: t?.getAttribute('aria-expanded'),
        visible: !!p && !p.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && p.getBoundingClientRect().height > 0,
      };
    };
    return { first: read(0), second: read(1) };
  }, { sel: triggerSel });
  assert(after.second.expanded === 'true' && after.second.visible, `second accordion did not open: ${JSON.stringify(after.second)}`);
  assert(after.first.expanded === 'true' && after.first.visible, `first accordion closed when second opened: ${JSON.stringify(after.first)}`);
}));

test('contact FAQ: single-open accordion closes first when opening second', async () => withPage({}, async ({ page }) => {
  await open(page, 'contact.html');
  const triggerSel = '[data-accordion-single] [data-accordion-trigger]';
  const triggers = page.locator(triggerSel);
  assert(await triggers.count() >= 2, 'contact FAQ needs at least 2 triggers');
  const initial = await page.evaluate(panelOpenInPage, { sel: triggerSel, idx: 0 });
  if (!initial.ok) {
    // Allow implementations that start all closed: open first explicitly.
    await triggers.nth(0).click();
    await until(page, 'first FAQ opens', ({ sel }) => {
      const t = document.querySelectorAll(sel)[0];
      return t?.getAttribute('aria-expanded') === 'true';
    }, { sel: triggerSel }, 2000);
  }
  await triggers.nth(1).click();
  await until(page, 'second FAQ opens and first closes', ({ sel }) => {
    const list = [...document.querySelectorAll(sel)];
    const read = i => {
      const t = list[i];
      const p = document.getElementById(t?.getAttribute('aria-controls') || '');
      const cs = p ? getComputedStyle(p) : null;
      return {
        expanded: t?.getAttribute('aria-expanded'),
        visible: !!p && !p.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && p.getBoundingClientRect().height > 0,
      };
    };
    const second = read(1);
    const first = read(0);
    return second.expanded === 'true' && second.visible && first.expanded === 'false' && !first.visible;
  }, { sel: triggerSel }, 2500);
}));

test('contact prefill: URL params populate topic and message', async () => withPage({}, async ({ page }) => {
  await open(page, 'contact.html?topic=bespoke&piece=arlo-lounge-chair#enquiry', 300);
  await until(page, 'prefilled topic "Bespoke furniture" and message mentioning The Arlo Lounge Chair', () => {
    const topic = document.querySelector('#contact-topic');
    const msg = document.querySelector('#contact-message');
    return topic?.value === 'Bespoke furniture'
      && !!msg && (msg.value || '').includes('The Arlo Lounge Chair');
  }, null, 3500);
}));

test('contact prefill: data-prefill-topic button sets select and focuses message', async () => withPage({}, async ({ page }) => {
  await open(page, 'contact.html');
  const btn = page.locator('[data-prefill-topic]').first();
  const val = await btn.getAttribute('data-prefill-topic');
  assert(val, 'data-prefill-topic button has no value');
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await until(page, 'topic select set and message focused', (v) => {
    const topic = document.querySelector('#contact-topic');
    const active = document.activeElement;
    return topic?.value === v && !!active && (active.id === 'contact-message' || active.getAttribute('name') === 'message');
  }, val, 2500);
}));

test('forms: contact validation errors then success and reset', async () => withPage({}, async ({ page }) => {
  await open(page, 'contact.html');
  const form = page.locator('form[data-form="contact"]').first();
  const submit = form.locator('button[type="submit"]').first();
  const status = form.locator('[data-form-status]').first();
  await submit.click();
  await until(page, 'empty contact submit shows name error', () => {
    const e = document.querySelector('[data-error-for="name"]');
    if (!e) return false;
    const cs = getComputedStyle(e);
    return !e.hidden && cs.display !== 'none' && cs.visibility !== 'hidden'
      && e.getBoundingClientRect().height > 0 && (e.textContent || '').trim().length > 0;
  }, null, 2500);
  const nameInvalid = await page.locator('#contact-name').getAttribute('aria-invalid');
  eq(nameInvalid, 'true', 'name input aria-invalid after empty submit');
  const statusClassAfterEmpty = await status.getAttribute('class') || '';
  assert(!statusClassAfterEmpty.includes('is-success'), `empty contact submit marked status success: "${statusClassAfterEmpty}"`);
  await page.locator('#contact-name').fill('Ada');
  await page.locator('#contact-email').fill('bad');
  await page.locator('#contact-topic').selectOption('General enquiry');
  await page.locator('#contact-message').fill('I would like to enquire about a bespoke piece.');
  await submit.click();
  await until(page, 'invalid email shows email error', () => {
    const e = document.querySelector('[data-error-for="email"]');
    if (!e) return false;
    const cs = getComputedStyle(e);
    return !e.hidden && cs.display !== 'none' && cs.visibility !== 'hidden'
      && e.getBoundingClientRect().height > 0 && (e.textContent || '').trim().length > 0;
  }, null, 2500);
  const nameErrVisible = await page.evaluate(() => {
    const e = document.querySelector('[data-error-for="name"]');
    if (!e) return false;
    const cs = getComputedStyle(e);
    return !e.hidden && cs.display !== 'none' && e.getBoundingClientRect().height > 0;
  });
  assert(!nameErrVisible, 'name error still visible after valid name + invalid email submit');
  await page.locator('#contact-email').fill('ada@example.com');
  await submit.click();
  await until(page, 'contact success status with Ada', () => {
    const s = document.querySelector('form[data-form="contact"] [data-form-status]');
    if (!s) return false;
    const t = (s.textContent || '').trim();
    return s.classList.contains('is-success') && t.includes('Ada');
  }, null, 3000);
  await page.waitForTimeout(200);
  eq(await page.locator('#contact-name').inputValue(), '', 'contact form name reset after success');
  eq(await page.locator('#contact-message').inputValue(), '', 'contact form message reset after success');
}));

test('forms: newsletter empty error then valid success', async () => withPage({}, async ({ page }) => {
  await open(page, 'index.html');
  const form = page.locator('form[data-form="newsletter"]').first();
  const input = form.locator('input[type="email"], input[name="email"]').first();
  const status = form.locator('[data-form-status]').first();
  const submit = form.locator('button[type="submit"]').first();
  await submit.click();
  await until(page, 'empty newsletter submit signals error', () => {
    const f = document.querySelector('form[data-form="newsletter"]');
    if (!f) return false;
    const s = f.querySelector('[data-form-status]');
    const i = f.querySelector('input[type="email"], input[name="email"]');
    const err = f.querySelector('[data-error-for], .field__error, .form-error');
    const sTxt = clean(s?.textContent);
    function clean(x) { return (x || '').replace(/\s+/g, ' ').trim(); }
    const errVis = !!err && !err.hidden && getComputedStyle(err).display !== 'none' && clean(err.textContent).length > 0;
    return (sTxt.length > 0 && !s?.classList.contains('is-success')) || i?.getAttribute('aria-invalid') === 'true' || errVis;
  }, null, 2500);
  const cls = await status.getAttribute('class') || '';
  assert(!cls.includes('is-success'), 'empty newsletter submit marked status success');
  await input.fill('ada@example.com');
  await submit.click();
  await until(page, 'newsletter valid submit succeeds', () => {
    const s = document.querySelector('form[data-form="newsletter"] [data-form-status]');
    if (!s) return false;
    const t = (s.textContent || '').trim();
    if (!t) return false;
    return s.classList.contains('is-success') || /thank|subscrib|success|welcome|confirmed/i.test(t);
  }, null, 3000);
}));

test('navigation: clicking internal link navigates within ~2s', async () => withPage({}, async ({ page }) => {
  await open(page, 'index.html');
  const link = page.locator('main a[href="collections.html"]').first();
  assert(await link.count() > 0, 'no internal link to collections.html found in main');
  await link.click({ timeout: 3000 });
  await page.waitForURL(/\/collections\.html$/, { timeout: 3500 }).catch(() => {
    throw new Error(`navigation did not reach collections.html; current URL: ${page.url()}`);
  });
  await page.waitForLoadState('load').catch(() => {});
  assert(new URL(page.url()).pathname.endsWith('/collections.html'), `unexpected URL ${page.url()}`);
}));

// ---------------------------------------------------------------- screenshots (--shots)
async function captureShots() {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  const jobs = [
    { width: 1440, height: 900, pages: ['index.html', 'furniture.html', 'products/arlo-lounge-chair.html', 'collections.html', 'journal.html', 'contact.html', 'our-story.html', 'spaces.html', 'objects.html', '404.html'] },
    { width: 390, height: 844, pages: ['index.html', 'furniture.html', 'products/arlo-lounge-chair.html', 'contact.html'] },
  ];
  let count = 0;
  for (const job of jobs) {
    await withPage({ viewport: { width: job.width, height: job.height }, skipIntro: true }, async ({ page }) => {
      for (const p of job.pages) {
        try {
          await open(page, p, 500);
          const name = `${job.width}-${p.replace(/\//g, '__').replace(/\.html$/, '')}.png`;
          await page.screenshot({ path: path.join(SHOTS_DIR, name), fullPage: true });
          count++;
        } catch (e) {
          console.log(`  (screenshot failed: ${p} @${job.width}: ${cleanText(e.message).slice(0, 100)})`);
        }
      }
    });
  }
  console.log(`Screenshots: ${count} saved to ${SHOTS_DIR}`);
}

// ---------------------------------------------------------------- main
async function main() {
  if (!BASE_ARG) {
    const started = await startServer();
    serverRef.current = started.server;
    BASE = started.baseUrl;
    console.log(`Static server: ${BASE} (root ${ROOT})`);
  } else {
    BASE = BASE_ARG;
    console.log(`Using existing server: ${BASE}`);
  }
  if (!fs.existsSync(AXE_PATH)) throw new Error(`axe-core not found at ${AXE_PATH}`);
  axeSource = fs.readFileSync(AXE_PATH, 'utf8');

  const chromium = await loadChromium();
  try {
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  } catch (e) {
    browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  }

  console.log(`Pages discovered: ${ALL_PAGES.length}${QUICK ? ' (quick mode)' : ''}${FILTER ? ` | filter: ${FILTER}` : ''}\n`);
  let pass = 0, fail = 0, skip = 0;
  const failures = [];
  const t0 = Date.now();
  try {
    for (const t of tests) {
      if (FILTER && !t.name.toLowerCase().includes(FILTER.toLowerCase())) { skip++; continue; }
      const start = Date.now();
      try {
        await t.fn();
        pass++;
        console.log(`  PASS  ${t.name} (${Date.now() - start}ms)`);
      } catch (e) {
        fail++;
        const msg = cleanText(e && e.message ? e.message.split('\n')[0] : String(e));
        failures.push({ name: t.name, msg });
        console.log(`  FAIL  ${t.name} — ${msg.slice(0, 180)} (${Date.now() - start}ms)`);
      }
    }
    if (SHOTS) await captureShots();
  } finally {
    await browser.close().catch(() => {});
    if (serverRef.current) await new Promise(res => serverRef.current.close(res));
  }

  console.log(`\n${'='.repeat(72)}`);
  console.log(`QA summary — PASS ${pass} / FAIL ${fail}${skip ? ` / SKIP ${skip}` : ''}  (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  if (failures.length) {
    console.log('\nFailures:');
    failures.forEach((f, i) => console.log(`  ${i + 1}. ${f.name}\n     ${f.msg}`));
  }
  process.exitCode = fail > 0 ? 1 : 0;
}

main().catch(err => {
  console.error('QA suite crashed:', err);
  try { if (browser) browser.close(); } catch { /* ignore */ }
  try { if (serverRef.current) serverRef.current.close(); } catch { /* ignore */ }
  process.exitCode = 1;
});
