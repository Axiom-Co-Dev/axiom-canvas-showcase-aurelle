/**
 * AURELLE — Shared HTML shell, header, footer, dialogs and small view helpers.
 */
import { brand, currencies, i18n } from './data.mjs';

export const esc = (s = '') =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export const NAV = [
  { id: 'home', key: 'nav.home', href: 'index.html' },
  { id: 'collections', key: 'nav.collections', href: 'collections.html' },
  { id: 'furniture', key: 'nav.furniture', href: 'furniture.html' },
  { id: 'objects', key: 'nav.objects', href: 'objects.html' },
  { id: 'spaces', key: 'nav.spaces', href: 'spaces.html' },
  { id: 'story', key: 'nav.story', href: 'our-story.html' },
  { id: 'journal', key: 'nav.journal', href: 'journal.html' },
  { id: 'contact', key: 'nav.contact', href: 'contact.html' },
];

export const icons = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.75"/><path d="M16 16l4.5 4.5"/></svg>',
  heart:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.2c-1.6-1-7.4-4.8-7.4-9.9A4.15 4.15 0 0 1 12 7.6a4.15 4.15 0 0 1 7.4 2.7c0 5.1-5.8 8.9-7.4 9.9Z"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M5.6 8.2h12.8l1 11.3H4.6l1-11.3Z"/><path d="M9 8.2V6.4a3 3 0 0 1 6 0v1.8"/></svg>',
  close:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  arrow:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15.5M13.5 6l6 6-6 6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
};

/** Responsive <img> helper. Widths refer to prepared WebP derivatives. */
export function img(prefix, base, opts = {}) {
  const {
    alt,
    widths = [800, 1400],
    sizes = '(max-width: 800px) 100vw, 50vw',
    eager = false,
    className = '',
    loading,
  } = opts;
  const src = `${prefix}assets/images/${base}-${widths[0]}.webp`;
  const srcset = widths
    .map((w) => `${prefix}assets/images/${base}-${w}.webp ${w}w`)
    .join(', ');
  const loadAttrs = eager
    ? 'loading="eager" fetchpriority="high"'
    : `loading="${loading || 'lazy'}" decoding="async"`;
  return `<img src="${src}" srcset="${srcset}" sizes="${esc(sizes)}" alt="${esc(alt)}" width="1400" height="933" ${loadAttrs}${className ? ` class="${esc(className)}"` : ''}>`;
}

/** Framed responsive image with a fixed aspect ratio (prevents layout shift). */
export function frame(prefix, base, opts = {}) {
  const {
    alt = '',
    ratio = '4 / 5',
    widths = [800, 1400],
    sizes = '(max-width: 700px) 100vw, 50vw',
    eager = false,
    className = '',
    imgClass = '',
  } = opts;
  return `<div class="media${className ? ` ${className}` : ''}" style="--ratio: ${ratio}">${img(prefix, base, {
    alt,
    widths,
    sizes,
    eager,
    className: imgClass,
  })}</div>`;
}

export function formatEUR(prefix, value) {
  return `€${value.toLocaleString('en-US')}`;
}

/* ------------------------------------------------------------------ */
/* Header                                                              */
/* ------------------------------------------------------------------ */

function header(prefix, current, overlay) {
  const links = NAV.map(
    (item) =>
      `<a href="${prefix}${item.href}"${item.id === current ? ' aria-current="page"' : ''} data-i18n="${item.key}">${i18n.en[item.key]}</a>`
  ).join('');

  return `
<a class="skip-link" href="#main" data-i18n="common.skip">Skip to content</a>
<header class="site-header${overlay ? ' site-header--overlay' : ''}" data-site-header>
  <div class="site-header__inner">
    <button class="menu-toggle" type="button" data-menu-open aria-haspopup="dialog" aria-controls="menu-dialog" aria-expanded="false" aria-label="Menu" data-i18n-aria="common.menu">
      <span class="menu-toggle__icon" aria-hidden="true"><span></span><span></span></span>
      <span class="menu-toggle__label" data-i18n="common.menu">Menu</span>
    </button>
    <a class="wordmark" href="${prefix}index.html" aria-label="AURELLE — home">AURELLE</a>
    <div class="header-actions">
      <button class="icon-btn" type="button" data-search-open aria-haspopup="dialog" aria-controls="search-dialog" aria-label="Search" data-i18n-aria="util.search">${icons.search}</button>
      <button class="icon-btn icon-btn--fav" type="button" data-favourites-open aria-haspopup="dialog" aria-controls="favourites-dialog" aria-label="Favourites" data-i18n-aria="util.favourites">${icons.heart}<span class="icon-btn__count" data-fav-count hidden>0</span></button>
      <button class="icon-btn icon-btn--bag" type="button" data-bag-open aria-haspopup="dialog" aria-controls="bag-dialog" aria-label="Bag" data-i18n-aria="util.bag">${icons.bag}<span class="icon-btn__count" data-bag-count hidden>0</span></button>
    </div>
  </div>
  <nav class="site-header__nav" aria-label="Primary">${links}</nav>
</header>`;
}

/* ------------------------------------------------------------------ */
/* Footer                                                              */
/* ------------------------------------------------------------------ */

function currencyOptions() {
  return currencies
    .map(
      (c) =>
        `<option value="${c.code}"${c.code === 'EUR' ? ' selected' : ''}>${esc(c.label)}</option>`
    )
    .join('');
}

function footer(prefix) {
  return `
<footer class="site-footer" aria-labelledby="footer-heading">
  <h2 id="footer-heading" class="visually-hidden">AURELLE footer</h2>
  <div class="container">
    <div class="footer-main">
      <div class="footer-brand">
        <a class="wordmark wordmark--footer" href="${prefix}index.html" aria-label="AURELLE — home">AURELLE</a>
        <p class="footer-tagline">Objects that make a space feel like yours.</p>
        <form class="newsletter" data-form="newsletter" novalidate>
          <label class="newsletter__label" for="newsletter-email" data-i18n="newsletter.title">Letters from Copenhagen</label>
          <p class="newsletter__text" data-i18n="newsletter.text">Receive early previews of new collections, open atelier days and occasional notes from the workshop.</p>
          <div class="newsletter__row">
            <input class="newsletter__input" id="newsletter-email" name="email" type="email" inputmode="email" autocomplete="email" required placeholder="Your email address" data-i18n-placeholder="newsletter.placeholder">
            <button class="btn btn--light" type="submit" data-i18n="newsletter.button">Subscribe</button>
          </div>
          <p class="newsletter__status form-status" data-form-status role="status" aria-live="polite"></p>
          <p class="form-note form-note--dark" data-i18n="form.note">Concept site: this form is validated in your browser and is not transmitted.</p>
        </form>
      </div>
      <nav class="footer-nav" aria-label="Footer">
        <div class="footer-col">
          <h3 class="footer-col__title" data-i18n="footer.explore">Explore</h3>
          <ul>
            <li><a href="${prefix}collections.html" data-i18n="nav.collections">Collections</a></li>
            <li><a href="${prefix}furniture.html" data-i18n="nav.furniture">Furniture</a></li>
            <li><a href="${prefix}objects.html" data-i18n="nav.objects">Objects</a></li>
            <li><a href="${prefix}spaces.html" data-i18n="nav.spaces">Spaces</a></li>
            <li><a href="${prefix}journal.html" data-i18n="nav.journal">Journal</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h3 class="footer-col__title" data-i18n="footer.studio">Studio</h3>
          <ul>
            <li><a href="${prefix}our-story.html" data-i18n="nav.story">Our Story</a></li>
            <li><a href="${prefix}contact.html#studio" data-i18n="footer.showroom">Showroom &amp; Hours</a></li>
            <li><a href="${prefix}contact.html#enquiry" data-i18n="footer.consult">Private Consultation</a></li>
            <li><a href="${prefix}contact.html#services" data-i18n="footer.trade">Trade &amp; Architects</a></li>
            <li><a href="mailto:${brand.press}" data-i18n="footer.press">Press</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h3 class="footer-col__title" data-i18n="footer.care">Client care</h3>
          <ul>
            <li><a href="${prefix}contact.html#client-care" data-i18n="footer.delivery">Delivery &amp; Returns</a></li>
            <li><a href="${prefix}contact.html#client-care" data-i18n="footer.materialCare">Material Care</a></li>
            <li><a href="${prefix}contact.html#client-care">FAQ</a></li>
            <li><a href="${prefix}contact.html" data-i18n="nav.contact">Contact</a></li>
            <li><a href="${prefix}credits.html" data-i18n="footer.credits">Image credits</a></li>
          </ul>
        </div>
        <div class="footer-col footer-col--contact">
          <h3 class="footer-col__title" data-i18n="footer.follow">Follow</h3>
          <ul>
            <li><a href="${brand.instagram}" target="_blank" rel="noopener noreferrer">Instagram <span aria-hidden="true">↗</span></a></li>
            <li><a href="${brand.pinterest}" target="_blank" rel="noopener noreferrer">Pinterest <span aria-hidden="true">↗</span></a></li>
            <li><a href="mailto:${brand.email}">${brand.email}</a></li>
          </ul>
          <address class="footer-address">
            18 Bredgade<br>${brand.address.split(', ').slice(-1)[0]}<br>${brand.hours}
          </address>
        </div>
      </nav>
    </div>
    <div class="footer-bottom">
      <p class="footer-legal">© 2026 AURELLE Studio. <span data-i18n="footer.rights">All rights reserved.</span> <span data-i18n="footer.concept">Concept website created for AURELLE. AURELLE is a fictional brand.</span></p>
      <div class="footer-prefs">
        <label class="pref">
          <span data-i18n="util.currency">Currency</span>
          <select data-currency-select aria-label="Currency">${currencyOptions()}</select>
        </label>
        <label class="pref">
          <span data-i18n="util.language">Language</span>
          <select data-language-select aria-label="Language">
            <option value="en" selected>English</option>
            <option value="da">Dansk</option>
          </select>
        </label>
      </div>
    </div>
  </div>
</footer>`;
}

/* ------------------------------------------------------------------ */
/* Dialogs & overlays                                                  */
/* ------------------------------------------------------------------ */

function dialogs(prefix, intro = false) {
  const menuLinks = NAV.map(
    (item, i) => `
      <li class="menu-nav__item">
        <a class="menu-nav__link" href="${prefix}${item.href}" data-menu-link>
          <span class="menu-nav__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
          <span class="menu-nav__label" data-i18n="${item.key}">${i18n.en[item.key]}</span>
        </a>
      </li>`
  ).join('');

  return `
<dialog class="menu-dialog" id="menu-dialog" aria-labelledby="menu-dialog-title">
  <div class="menu-dialog__inner">
    <div class="menu-dialog__top">
      <h2 class="eyebrow" id="menu-dialog-title" data-i18n="menu.eyebrow">Navigation</h2>
      <button class="menu-close" type="button" data-menu-close>
        <span data-i18n="common.close">Close</span>
        ${icons.close}
      </button>
    </div>
    <div class="menu-dialog__body">
      <nav class="menu-nav-wrap" aria-label="Menu">
        <ol class="menu-nav">${menuLinks}</ol>
      </nav>
      <aside class="menu-feature" aria-label="Featured">
        <figure class="menu-feature__figure">
          ${frame(prefix, 'editorial-sideboard', { alt: 'A walnut sideboard with a dark branch vase and candles in a quiet interior.', ratio: '4 / 5', widths: [900, 1600], sizes: '(max-width: 900px) 100vw, 40vw' })}
          <figcaption class="menu-feature__caption">
            <span class="eyebrow" data-i18n="menu.featured">Featured</span>
            <span class="menu-feature__title" data-i18n="menu.featuredTitle">Quiet luxury, shaped by hand.</span>
          </figcaption>
        </figure>
        <p class="menu-feature__note" data-i18n="menu.note">Copenhagen · Established 2018</p>
      </aside>
    </div>
  </div>
</dialog>

<dialog class="search-dialog" id="search-dialog" aria-labelledby="search-title">
  <div class="search-panel" data-search-panel>
    <div class="search-panel__head">
      <h2 class="visually-hidden" id="search-title" data-i18n="search.title">Search</h2>
      <form class="search-form" role="search" data-search-form>
        <span class="search-form__icon">${icons.search}</span>
        <input class="search-form__input" type="search" name="q" data-search-input autocomplete="off" placeholder="Search furniture, objects, projects, journal…" data-i18n-placeholder="search.placeholder" aria-label="Search">
        <button class="text-btn" type="button" data-search-close><span data-i18n="common.close">Close</span></button>
      </form>
    </div>
    <div class="search-panel__body">
      <div class="search-hint" data-search-hint>
        <p class="search-hint__text" data-i18n="search.hint">Start typing to search the collection, spaces and journal.</p>
        <p class="eyebrow search-hint__label" data-i18n="search.popular">Popular searches</p>
        <div class="search-chips">
          <button class="chip" type="button" data-search-suggestion="Arlo">Arlo</button>
          <button class="chip" type="button" data-search-suggestion="Travertine">Travertine</button>
          <button class="chip" type="button" data-search-suggestion="Coastal">Coastal</button>
          <button class="chip" type="button" data-search-suggestion="Linen">Linen</button>
          <button class="chip" type="button" data-search-suggestion="Journal">Journal</button>
        </div>
      </div>
      <div class="search-results" data-search-results hidden></div>
    </div>
  </div>
</dialog>

<dialog class="drawer" id="favourites-dialog" aria-labelledby="fav-title">
  <div class="drawer__inner" data-drawer-panel>
    <div class="drawer__head">
      <h2 class="drawer__title" id="fav-title" data-i18n="fav.title">Favourites</h2>
      <button class="icon-btn" type="button" data-favourites-close aria-label="Close" data-i18n-aria="common.close">${icons.close}</button>
    </div>
    <div class="drawer__body" data-fav-list></div>
    <div class="drawer__foot">
      <p class="drawer__note" data-i18n="fav.note">Your favourites are stored only in this browser.</p>
    </div>
  </div>
</dialog>

<dialog class="drawer" id="bag-dialog" aria-labelledby="bag-title">
  <div class="drawer__inner" data-drawer-panel>
    <div class="drawer__head">
      <h2 class="drawer__title" id="bag-title" data-i18n="bag.title">Your Bag</h2>
      <button class="icon-btn" type="button" data-bag-close aria-label="Close" data-i18n-aria="common.close">${icons.close}</button>
    </div>
    <div class="drawer__body" data-bag-list></div>
    <div class="drawer__foot">
      <div class="bag-total" data-bag-total-row hidden>
        <span data-i18n="bag.subtotal">Subtotal</span>
        <span class="bag-total__value" data-bag-subtotal>€0</span>
      </div>
      <a class="btn btn--primary btn--full" href="${prefix}contact.html#enquiry" data-bag-enquire hidden><span data-i18n="bag.enquire">Enquire about your selection</span> ${icons.arrow}</a>
      <p class="drawer__note" data-i18n="bag.note">The bag is an enquiry shortlist — there is no online checkout.</p>
    </div>
  </div>
</dialog>

${intro ? `<div class="intro" id="intro" role="status" aria-label="Loading AURELLE">
  <div class="intro__inner">
    <p class="intro__wordmark" data-intro-wordmark>AURELLE</p>
    <p class="intro__tagline" data-intro-tagline>Objects that make a space feel like yours.</p>
    <div class="intro__progress" data-intro-progress>
      <div class="intro__track"><span class="intro__line" data-intro-line></span></div>
      <span class="intro__percent" data-intro-percent>0%</span>
    </div>
    <p class="intro__final" data-intro-final>A quieter kind of luxury.</p>
  </div>
  <button class="intro__skip" type="button" data-intro-skip><span data-i18n="common.skipIntro">Skip intro</span></button>
</div>` : ''}

<div class="toast" id="toast" role="status" aria-live="polite" aria-atomic="true"></div>`;
}

/* ------------------------------------------------------------------ */
/* Document shell                                                      */
/* ------------------------------------------------------------------ */

export function htmlShell({
  title,
  description,
  depth = 0,
  current = '',
  overlay = false,
  bodyClass = '',
  intro = false,
  main,
  headExtra = '',
  catalog = [],
  searchIndex = [],
}) {
  const prefix = depth === 0 ? '' : '../'.repeat(depth);
  const fullTitle =
    title === 'AURELLE — Contemporary Scandinavian Luxury Furniture & Interiors'
      ? title
      : `${title} — AURELLE`;
  const favicon =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23F4F1EB'/%3E%3Ctext x='32' y='44' font-family='Georgia,serif' font-size='38' text-anchor='middle' fill='%23242522'%3EA%3C/text%3E%3C/svg%3E";
  return `<!doctype html>
<html lang="en" data-root="${prefix}"${intro ? ' data-intro' : ''}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#F4F1EB">
  <meta property="og:title" content="${esc(fullTitle)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="website">
  <link rel="icon" href="${favicon}">
  <link rel="preload" href="${prefix}assets/fonts/cormorant-garamond-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${prefix}assets/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${prefix}assets/css/styles.css">
  ${headExtra}
  <script>(function(){var d=document.documentElement;d.classList.add('js');try{var l=localStorage.getItem('aurelle.lang');if(l==='da'){d.lang='da';}}catch(e){}try{var seen=sessionStorage.getItem('aurelle.introSeen');var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(!seen&&!reduce&&d.hasAttribute('data-intro')){d.classList.add('intro-pending');setTimeout(function(){d.classList.remove('intro-pending','intro-lock');},3200);}}catch(e){}})();</script>
</head>
<body class="${bodyClass}${overlay ? ' has-overlay-header' : ''}">
  ${header(prefix, current, overlay)}
  ${main}
  ${footer(prefix)}
  ${dialogs(prefix, intro)}
  <script type="application/json" data-catalog>${JSON.stringify(catalog).replace(/</g, '\\u003c')}</script>
  <script type="application/json" data-search-index>${JSON.stringify(searchIndex).replace(/</g, '\\u003c')}</script>
  <script type="application/json" data-i18n-dict>${JSON.stringify(i18n).replace(/</g, '\\u003c')}</script>
  <script type="module" src="${prefix}assets/js/main.js"></script>
</body>
</html>
`;
}
