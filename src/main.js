/* ==================================================================
   AURELLE — Site interactions
   One animation engine: Motion (self-hosted vendor bundle).
   All motion is skipped or reduced when prefers-reduced-motion is set.
   No backend: favourites, bag, currency and language live in the browser.
   ================================================================== */
import { animate, inView, scroll, stagger } from '../assets/js/vendor/motion.js';

const doc = document.documentElement;
const root = doc.dataset.root || '';
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = [0.22, 1, 0.36, 1];
const EASE_IN = [0.4, 0, 1, 1];
// Shared by the linen scrim dissolve and the hero image settle so both read
// as one motion. The scrim drifts up only slightly while it fades out.
const INTRO_EXIT_MS = 950;
const INTRO_EXIT_EASE = [0.37, 0, 0.18, 1];

/* ------------------------------------------------------------------ */
/* Embedded data                                                       */
/* ------------------------------------------------------------------ */

function readJSON(selector) {
  const el = $(selector);
  if (!el) return null;
  try {
    return JSON.parse(el.textContent);
  } catch {
    return null;
  }
}

const catalog = readJSON('[data-catalog]') || [];
const searchIndex = readJSON('[data-search-index]') || [];
const dict = readJSON('[data-i18n-dict]') || { en: {}, da: {} };
const bySlug = new Map(catalog.map((p) => [p.slug, p]));

/* ------------------------------------------------------------------ */
/* Small utilities                                                     */
/* ------------------------------------------------------------------ */

const esc = (s = '') =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

function safe(fn) {
  try {
    fn();
  } catch (err) {
    /* keep the rest of the page alive if one module misbehaves */
    if (typeof console !== 'undefined') console.warn('[aurelle]', err);
  }
}

const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable */
    }
  },
  getRaw(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setRaw(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage unavailable */
    }
  },
};

const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15.5M13.5 6l6 6-6 6"/></svg>';

const EXTRA = {
  en: {
    favAdded: 'Saved to favourites',
    favRemoved: 'Removed from favourites',
    bagAdded: 'Added to your bag',
    bagRemoved: 'Removed from your bag',
    searchEmptyHint: 'Try a different search term.',
    formCheck: 'Please check the highlighted fields.',
  },
  da: {
    favAdded: 'Gemt som favorit',
    favRemoved: 'Fjernet fra favoritter',
    bagAdded: 'Lagt i kurven',
    bagRemoved: 'Fjernet fra kurven',
    searchEmptyHint: 'Prøv et andet søgeord.',
    formCheck: 'Kontroller venligst de markerede felter.',
  },
};

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */

let lang = store.getRaw('aurelle.lang') === 'da' ? 'da' : 'en';

const CURRENCIES = {
  EUR: { rate: 1, locale: 'en-IE' },
  USD: { rate: 1.08, locale: 'en-US' },
  GBP: { rate: 0.85, locale: 'en-GB' },
  DKK: { rate: 7.46, locale: 'da-DK' },
};

let currency = store.getRaw('aurelle.currency');
if (!currency || !CURRENCIES[currency]) currency = 'EUR';

let favs = store.get('aurelle.favs', []);
if (!Array.isArray(favs)) favs = [];
favs = Array.from(new Set(favs.filter((slug) => bySlug.has(slug))));

let bag = store.get('aurelle.bag', []);
if (!Array.isArray(bag)) bag = [];
bag = bag
  .filter((item) => item && bySlug.has(item.slug))
  .map((item) => ({
    slug: item.slug,
    finish: typeof item.finish === 'string' ? item.finish : '',
    qty: Math.min(9, Math.max(1, parseInt(item.qty, 10) || 1)),
  }));

function t(key, vars) {
  const table = dict[lang] || {};
  let str = table[key] ?? (dict.en && dict.en[key]) ?? key;
  if (vars) {
    for (const k of Object.keys(vars)) str = str.replaceAll(`{${k}}`, vars[k]);
  }
  return str;
}

function x(key) {
  return (EXTRA[lang] && EXTRA[lang][key]) || EXTRA.en[key] || key;
}

/* ------------------------------------------------------------------ */
/* Money                                                               */
/* ------------------------------------------------------------------ */

function formatMoney(eur, code = currency) {
  const c = CURRENCIES[code] || CURRENCIES.EUR;
  const value = Math.round(Number(eur) * c.rate);
  try {
    return new Intl.NumberFormat(c.locale, {
      style: 'currency',
      currency: code in CURRENCIES ? code : 'EUR',
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `€${value.toLocaleString('en-US')}`;
  }
}

function applyCurrency() {
  $$('[data-currency-select]').forEach((sel) => {
    sel.value = currency;
  });
  $$('[data-price]').forEach((el) => {
    const eur = Number(el.dataset.price);
    if (Number.isFinite(eur)) el.textContent = formatMoney(eur);
  });
  safe(renderFavs);
  safe(renderBag);
}

/* ------------------------------------------------------------------ */
/* Toast                                                               */
/* ------------------------------------------------------------------ */

let toastTimer = 0;
function toast(message) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2600);
}

/* ------------------------------------------------------------------ */
/* Favourites                                                          */
/* ------------------------------------------------------------------ */

function syncFavUI() {
  $$('[data-fav-count]').forEach((el) => {
    el.textContent = String(favs.length);
    el.hidden = favs.length === 0;
  });
  $$('[data-fav-toggle]').forEach((btn) => {
    const on = favs.includes(btn.dataset.favToggle);
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    const off = $('[data-fav-text-off]', btn);
    const onText = $('[data-fav-text-on]', btn);
    if (off && onText) {
      off.hidden = on;
      onText.hidden = !on;
    }
  });
  renderFavs();
}

function renderFavs() {
  const list = $('[data-fav-list]');
  if (!list) return;
  const items = favs.map((slug) => bySlug.get(slug)).filter(Boolean);
  if (!items.length) {
    list.innerHTML = `<div class="drawer-empty">
      <p class="drawer-empty__title">${esc(t('fav.empty'))}</p>
      <p class="drawer-empty__hint">${esc(t('fav.emptyHint'))}</p>
    </div>`;
    return;
  }
  list.innerHTML = items
    .map(
      (p) => `<article class="fav-item" data-fav-row="${esc(p.slug)}">
        <a class="bag-item__media" href="${root}${esc(p.url)}" tabindex="-1" aria-hidden="true">
          <span class="media" style="--ratio: 4 / 5"><img src="${root}${esc(p.image)}" alt="" width="76" height="95" loading="lazy" decoding="async"></span>
        </a>
        <div class="fav-item__body">
          <h3 class="bag-item__title"><a href="${root}${esc(p.url)}">${esc(p.name)}</a></h3>
          <p class="bag-item__meta">${esc(p.material)}</p>
          <p class="bag-item__price" data-price="${p.price}">${esc(formatMoney(p.price))}</p>
          <div class="fav-item__actions">
            <a class="text-link" href="${root}${esc(p.url)}"><span>${esc(t('fav.view'))}</span>${ARROW}</a>
            <button class="fav-item__remove" type="button" data-fav-remove="${esc(p.slug)}">${esc(t('bag.remove'))}</button>
          </div>
        </div>
      </article>`
    )
    .join('');
}

function toggleFav(slug) {
  if (!bySlug.has(slug)) return;
  const idx = favs.indexOf(slug);
  if (idx >= 0) {
    favs.splice(idx, 1);
    store.set('aurelle.favs', favs);
    syncFavUI();
    toast(x('favRemoved'));
  } else {
    favs.push(slug);
    store.set('aurelle.favs', favs);
    syncFavUI();
    toast(x('favAdded'));
  }
}

function removeFav(slug) {
  const idx = favs.indexOf(slug);
  if (idx < 0) return;
  favs.splice(idx, 1);
  store.set('aurelle.favs', favs);
  syncFavUI();
}

/* ------------------------------------------------------------------ */
/* Bag (enquiry shortlist)                                             */
/* ------------------------------------------------------------------ */

function bagCount() {
  return bag.reduce((sum, item) => sum + item.qty, 0);
}

function bagSubtotalEUR() {
  return bag.reduce((sum, item) => {
    const p = bySlug.get(item.slug);
    return p ? sum + p.price * item.qty : sum;
  }, 0);
}

function saveBag() {
  store.set('aurelle.bag', bag);
}

function syncBagUI() {
  const count = bagCount();
  $$('[data-bag-count]').forEach((el) => {
    el.textContent = String(count);
    el.hidden = count === 0;
  });
  renderBag();
}

function renderBag() {
  const list = $('[data-bag-list]');
  const totalRow = $('[data-bag-total-row]');
  const subtotal = $('[data-bag-subtotal]');
  const enquire = $('[data-bag-enquire]');

  if (subtotal) subtotal.textContent = formatMoney(bagSubtotalEUR());
  if (totalRow) totalRow.hidden = bag.length === 0;
  if (enquire) enquire.hidden = bag.length === 0;
  if (!list) return;

  if (!bag.length) {
    list.innerHTML = `<div class="drawer-empty">
      <p class="drawer-empty__title">${esc(t('bag.empty'))}</p>
      <p class="drawer-empty__hint">${esc(t('bag.emptyHint'))}</p>
    </div>`;
    return;
  }

  list.innerHTML = bag
    .map((item, index) => {
      const p = bySlug.get(item.slug);
      if (!p) return '';
      const line = formatMoney(p.price * item.qty);
      return `<article class="bag-item" data-bag-row="${index}">
        <a class="bag-item__media" href="${root}${esc(p.url)}" tabindex="-1" aria-hidden="true">
          <span class="media" style="--ratio: 4 / 5"><img src="${root}${esc(p.image)}" alt="" width="76" height="95" loading="lazy" decoding="async"></span>
        </a>
        <div class="bag-item__body">
          <h3 class="bag-item__title"><a href="${root}${esc(p.url)}">${esc(p.name)}</a></h3>
          ${item.finish ? `<p class="bag-item__meta">${esc(item.finish)}</p>` : ''}
          <p class="bag-item__meta">${esc(p.material)}</p>
          <div class="bag-item__row">
            <div class="bag-item__qty">
              <button type="button" data-bag-dec="${index}" aria-label="${esc(t('bag.quantity'))} − ${esc(p.name)}">−</button>
              <span aria-live="polite">${item.qty}</span>
              <button type="button" data-bag-inc="${index}" aria-label="${esc(t('bag.quantity'))} + ${esc(p.name)}">+</button>
            </div>
            <span class="bag-item__price" data-price="${p.price * item.qty}">${esc(line)}</span>
          </div>
          <button class="bag-item__remove" type="button" data-bag-remove="${index}" aria-label="${esc(t('bag.remove'))} ${esc(p.name)}">${esc(t('bag.remove'))}</button>
        </div>
      </article>`;
    })
    .join('');
}

function addToBag(slug, finish, qty) {
  const p = bySlug.get(slug);
  if (!p) return;
  const amount = Math.min(9, Math.max(1, parseInt(qty, 10) || 1));
  const existing = bag.find((item) => item.slug === slug && item.finish === finish);
  if (existing) {
    existing.qty = Math.min(9, existing.qty + amount);
  } else {
    bag.push({ slug, finish, qty: amount });
  }
  saveBag();
  syncBagUI();
  openDialog($('#bag-dialog'));
  toast(x('bagAdded'));
}

/* ------------------------------------------------------------------ */
/* Dialogs (menu, search, favourites, bag)                             */
/* ------------------------------------------------------------------ */

function dialogPanel(dlg) {
  if (!dlg) return null;
  return (
    $('[data-drawer-panel]', dlg) ||
    $('[data-search-panel]', dlg) ||
    $('.menu-dialog__inner', dlg) ||
    dlg.firstElementChild
  );
}

function syncDialogState() {
  const anyOpen = $$('dialog[open]').length > 0;
  document.body.classList.toggle('has-dialog', anyOpen);
  const menuBtn = $('[data-menu-open]');
  const menuDlg = $('#menu-dialog');
  if (menuBtn && menuDlg) menuBtn.setAttribute('aria-expanded', menuDlg.open ? 'true' : 'false');
}

function openDialog(dlg) {
  if (!dlg || dlg.open) return;
  $$('dialog[open]').forEach((other) => {
    if (other !== dlg) {
      safe(() => closeDialog(other, true));
    }
  });
  try {
    dlg.showModal();
  } catch {
    dlg.setAttribute('open', '');
  }
  syncDialogState();

  if (reduceMotion) return;
  const panel = dialogPanel(dlg);
  try {
    if (dlg.id === 'menu-dialog') {
      if (panel) animate(panel, { opacity: [0, 1] }, { duration: 0.3, ease: EASE });
      const links = $$('[data-menu-link]', dlg);
      if (links.length) animate(links, { opacity: [0, 1], y: [16, 0] }, { duration: 0.45, delay: stagger(0.045, { startDelay: 0.06 }), ease: EASE });
    } else if (dlg.id === 'search-dialog') {
      if (panel) animate(panel, { opacity: [0, 1], y: [-14, 0] }, { duration: 0.36, ease: EASE });
    } else if (panel) {
      animate(panel, { opacity: [0, 1], x: ['36px', '0px'] }, { duration: 0.42, ease: EASE });
    }
  } catch {
    /* CSS fallback: dialog is already visible */
  }
}

function closeDialog(dlg, immediate = false) {
  if (!dlg || !dlg.open) return;
  const finish = () => {
    try {
      dlg.close();
    } catch {
      dlg.removeAttribute('open');
    }
    const panel = dialogPanel(dlg);
    if (panel) {
      panel.style.opacity = '';
      panel.style.transform = '';
    }
    syncDialogState();
  };
  if (reduceMotion || immediate) {
    finish();
    return;
  }
  const panel = dialogPanel(dlg);
  if (!panel) {
    finish();
    return;
  }
  let settled = false;
  const done = () => {
    if (settled) return;
    settled = true;
    finish();
  };
  const fallback = setTimeout(done, 360);
  try {
    const isDrawer = dlg.classList.contains('drawer');
    const out = isDrawer
      ? { opacity: [1, 0.4], x: ['0px', '40px'] }
      : dlg.id === 'search-dialog'
        ? { opacity: [1, 0], y: [0, -10] }
        : { opacity: [1, 0] };
    const controls = animate(panel, out, { duration: 0.26, ease: EASE_IN });
    if (controls && controls.finished && typeof controls.finished.then === 'function') {
      controls.finished.then(() => {
        clearTimeout(fallback);
        done();
      }).catch(() => {
        clearTimeout(fallback);
        done();
      });
    } else {
      clearTimeout(fallback);
      done();
    }
  } catch {
    clearTimeout(fallback);
    done();
  }
}

function initDialogs() {
  const menuDlg = $('#menu-dialog');
  const searchDlg = $('#search-dialog');
  const favDlg = $('#favourites-dialog');
  const bagDlg = $('#bag-dialog');

  const bindOpen = (sel, dlg, before) => {
    $$(sel).forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (before) before();
        openDialog(dlg);
      })
    );
  };
  const bindClose = (sel, dlg) => {
    $$(sel).forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        closeDialog(dlg);
      })
    );
  };

  bindOpen('[data-menu-open]', menuDlg);
  bindClose('[data-menu-close]', menuDlg);
  bindOpen('[data-search-open]', searchDlg, () => openSearch());
  bindClose('[data-search-close]', searchDlg);
  bindOpen('[data-favourites-open]', favDlg, () => renderFavs());
  bindClose('[data-favourites-close]', favDlg);
  bindOpen('[data-bag-open]', bagDlg, () => renderBag());
  bindClose('[data-bag-close]', bagDlg);

  $$('dialog').forEach((dlg) => {
    dlg.addEventListener('close', syncDialogState);
    dlg.addEventListener('cancel', () => {
      syncDialogState();
    });
    dlg.addEventListener('click', (e) => {
      if (e.target !== dlg) return;
      if (dlg.id === 'search-dialog') {
        closeDialog(dlg);
        return;
      }
      const r = dlg.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) closeDialog(dlg);
    });
  });

  // Favourites / bag line-item actions (delegated so dynamic rows work)
  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const favBtn = target.closest('[data-fav-toggle]');
    if (favBtn) {
      e.preventDefault();
      toggleFav(favBtn.dataset.favToggle);
      return;
    }
    const favRemove = target.closest('[data-fav-remove]');
    if (favRemove) {
      e.preventDefault();
      removeFav(favRemove.dataset.favRemove);
      return;
    }
    const bagRemove = target.closest('[data-bag-remove]');
    if (bagRemove) {
      e.preventDefault();
      const i = parseInt(bagRemove.dataset.bagRemove, 10);
      if (Number.isInteger(i) && bag[i]) {
        bag.splice(i, 1);
        saveBag();
        syncBagUI();
        toast(x('bagRemoved'));
      }
      return;
    }
    const bagInc = target.closest('[data-bag-inc]');
    if (bagInc) {
      e.preventDefault();
      const i = parseInt(bagInc.dataset.bagInc, 10);
      if (Number.isInteger(i) && bag[i] && bag[i].qty < 9) {
        bag[i].qty += 1;
        saveBag();
        syncBagUI();
      }
      return;
    }
    const bagDec = target.closest('[data-bag-dec]');
    if (bagDec) {
      e.preventDefault();
      const i = parseInt(bagDec.dataset.bagDec, 10);
      if (Number.isInteger(i) && bag[i] && bag[i].qty > 1) {
        bag[i].qty -= 1;
        saveBag();
        syncBagUI();
      }
    }
  });

  if (menuDlg) {
    menuDlg.addEventListener('close', () => {
      const btn = $('[data-menu-open]');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

const normalize = (s = '') =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

let lastSearchQuery = '';

function openSearch() {
  const input = $('[data-search-input]');
  lastSearchQuery = '';
  if (input) {
    input.value = '';
    renderSearch('');
    setTimeout(() => {
      try {
        input.focus({ preventScroll: true });
      } catch {
        input.focus();
      }
    }, 30);
  }
}

function renderSearch(query) {
  lastSearchQuery = query || '';
  const hint = $('[data-search-hint]');
  const results = $('[data-search-results]');
  const input = $('[data-search-input]');
  if (!hint || !results) return;
  const q = String(query || '').trim();

  if (!q) {
    hint.hidden = false;
    results.hidden = true;
    results.innerHTML = '';
    return;
  }

  const tokens = normalize(q).split(/\s+/).filter(Boolean);
  const nq = normalize(q);
  const matches = searchIndex
    .map((item) => {
      const title = normalize(item.title);
      const haystack = normalize([item.title, item.category, item.meta, item.text].join(' '));
      if (!tokens.every((tok) => haystack.includes(tok))) return null;
      let score = 0;
      if (title.includes(nq)) score += 10;
      if (title.startsWith(tokens[0])) score += 4;
      return { item, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .map((m) => m.item);

  hint.hidden = true;
  results.hidden = false;

  if (!matches.length) {
    results.innerHTML = `<p class="search-empty" role="status">${esc(t('search.noResults'))} <strong>“${esc(q)}”</strong>. ${esc(x('searchEmptyHint'))}</p>`;
    return;
  }

  const groups = [
    { type: 'product', label: t('search.products') },
    { type: 'space', label: t('search.spaces') },
    { type: 'journal', label: t('search.journal') },
  ];

  let html = `<p class="search-count" role="status">${matches.length} ${esc(t('search.results'))}</p>`;
  groups.forEach((group) => {
    const items = matches.filter((m) => m.type === group.type);
    if (!items.length) return;
    html += `<section class="search-group" aria-label="${esc(group.label)}">
      <h3 class="eyebrow search-group__title">${esc(group.label)}</h3>
      <div>${items
        .map(
          (item) => `<a class="search-result" href="${root}${esc(item.url)}">
            <span class="search-result__media"><span class="media" style="--ratio: 4 / 5"><img src="${root}${esc(item.image)}" alt="" width="58" height="73" loading="lazy" decoding="async"></span></span>
            <span class="search-result__body">
              <span class="search-result__title">${esc(item.title)}</span>
              <span class="search-result__meta">${esc(item.meta)}</span>
            </span>
            <span class="search-result__type">${esc(item.category)}</span>
          </a>`
        )
        .join('')}</div>
    </section>`;
  });
  results.innerHTML = html;

  if (input && input.value !== query) input.value = lastSearchQuery;
}

function initSearch() {
  const input = $('[data-search-input]');
  const form = $('[data-search-form]');
  if (!input) return;

  input.addEventListener('input', () => renderSearch(input.value));

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const first = $('[data-search-results] a.search-result');
      if (first) first.focus();
    });
  }

  $$('[data-search-suggestion]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const value = btn.dataset.searchSuggestion || btn.textContent.trim();
      input.value = value;
      renderSearch(value);
      try {
        input.focus({ preventScroll: true });
        input.setSelectionRange(value.length, value.length);
      } catch {
        input.focus();
      }
    });
  });

  const isEditable = (el) => {
    if (!(el instanceof Element)) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  };

  document.addEventListener('keydown', (e) => {
    if (doc.classList.contains('intro-pending')) return;
    const key = e.key.toLowerCase();
    if ((e.key === '/' && !isEditable(e.target) && !e.metaKey && !e.ctrlKey && !e.altKey) || ((e.metaKey || e.ctrlKey) && key === 'k')) {
      e.preventDefault();
      const dlg = $('#search-dialog');
      if (dlg && dlg.open) {
        input.focus();
      } else if (dlg) {
        openSearch();
        openDialog(dlg);
      }
    }
  });
}

/* ------------------------------------------------------------------ */
/* Header, reveals, stagger, craft scroll                              */
/* ------------------------------------------------------------------ */

function initHeader() {
  const header = $('[data-site-header]');
  if (!header) return;
  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
  window.addEventListener('scroll', update, { passive: true });
  update();
}

const inInitialView = (el) => {
  const r = el.getBoundingClientRect();
  return r.top < window.innerHeight && r.bottom > 0;
};

function initReveals() {
  if (reduceMotion) return;
  $$('.reveal').forEach((el) => {
    // Content already on screen paints immediately (keeps LCP honest).
    if (inInitialView(el)) return;
    const delay = (parseInt(el.dataset.revealDelay, 10) || 0) * 0.12;
    try {
      inView(
        el,
        () => {
          animate(el, { opacity: [0, 1], y: [28, 0] }, { duration: 0.85, delay, ease: EASE });
        },
        { amount: 0.12, margin: '0px 0px -6% 0px' }
      );
    } catch {
      /* leave visible */
    }
  });

  $$('[data-stagger]').forEach((container) => {
    const items = $$('.stagger-item', container).filter((el) => !inInitialView(el));
    if (!items.length) return;
    try {
      inView(
        container,
        () => {
          animate(items, { opacity: [0, 1], y: [22, 0] }, { duration: 0.8, delay: stagger(0.08), ease: EASE });
        },
        { amount: 0.05, margin: '0px 0px -5% 0px' }
      );
    } catch {
      /* leave visible */
    }
  });
}

function initCraftScroll() {
  const craft = $('[data-craft]');
  if (!craft) return;
  const bar = $('[data-craft-bar]', craft);
  const current = $('[data-craft-current]', craft);
  const steps = $$('[data-craft-step]', craft);
  if (!steps.length) return;

  if (reduceMotion) {
    steps.forEach((step) => step.classList.add('is-active'));
    return;
  }

  let lastIndex = -1;
  const update = (progress) => {
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
    const idx = Math.min(steps.length - 1, Math.max(0, Math.floor(p * steps.length * 0.999)));
    if (idx !== lastIndex) {
      lastIndex = idx;
      steps.forEach((step, i) => step.classList.toggle('is-active', i === idx));
      if (current) current.textContent = String(idx + 1).padStart(2, '0');
    }
  };

  try {
    scroll((progress) => update(progress), {
      target: craft,
      offset: ['start start', 'end end'],
    });
  } catch {
    /* fall through to manual update on scroll */
    const manual = () => {
      const r = craft.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      update(span > 0 ? -r.top / span : 0);
    };
    window.addEventListener('scroll', manual, { passive: true });
    manual();
  }

  // Paint an accurate first frame even before the scroll observer fires.
  const r = craft.getBoundingClientRect();
  const span = r.height - window.innerHeight;
  update(span > 0 ? -r.top / span : 0);
}

/* ------------------------------------------------------------------ */
/* Accordions                                                          */
/* ------------------------------------------------------------------ */

function initAccordions() {
  $$('.accordion').forEach((acc) => {
    const single = acc.hasAttribute('data-accordion-single');
    const triggers = $$('[data-accordion-trigger]', acc);

    const itemFor = (btn) => btn.closest('.accordion__item');
    const panelFor = (btn) => {
      const item = itemFor(btn);
      const id = btn.getAttribute('aria-controls');
      return (id && document.getElementById(id)) || (item && $('[data-accordion-panel]', item));
    };

    const openItem = (btn) => {
      const item = itemFor(btn);
      const panel = panelFor(btn);
      if (!item || !panel) return;
      item.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      panel.hidden = false;
      if (reduceMotion) return;
      const inner = panel.firstElementChild || panel;
      const height = inner.offsetHeight || panel.scrollHeight;
      try {
        panel.style.height = '0px';
        const controls = animate(panel, { height: ['0px', `${height}px`] }, { duration: 0.42, ease: EASE });
        const clear = () => {
          panel.style.height = '';
        };
        if (controls && controls.finished && controls.finished.then) controls.finished.then(clear).catch(clear);
        else setTimeout(clear, 450);
      } catch {
        panel.style.height = '';
      }
    };

    const closeItem = (btn) => {
      const item = itemFor(btn);
      const panel = panelFor(btn);
      if (!item || !panel) return;
      item.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      if (reduceMotion) {
        panel.hidden = true;
        return;
      }
      const height = panel.scrollHeight || panel.offsetHeight;
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        panel.hidden = true;
        panel.style.height = '';
      };
      try {
        panel.style.height = `${height}px`;
        const controls = animate(panel, { height: [`${height}px`, '0px'] }, { duration: 0.3, ease: EASE_IN });
        const fallback = setTimeout(finish, 380);
        if (controls && controls.finished && controls.finished.then) {
          controls.finished
            .then(() => {
              clearTimeout(fallback);
              finish();
            })
            .catch(() => {
              clearTimeout(fallback);
              finish();
            });
        }
      } catch {
        finish();
      }
    };

    triggers.forEach((btn) => {
      btn.addEventListener('click', () => {
        const isOpen = btn.getAttribute('aria-expanded') === 'true';
        if (single && !isOpen) {
          triggers.forEach((other) => {
            if (other !== btn && other.getAttribute('aria-expanded') === 'true') closeItem(other);
          });
        }
        if (isOpen) closeItem(btn);
        else openItem(btn);
      });
    });
  });
}

/* ------------------------------------------------------------------ */
/* Product page: gallery, finishes, quantity, add to bag               */
/* ------------------------------------------------------------------ */

function initProduct() {
  const productRoot = $('[data-product-root]');
  if (!productRoot) return;
  const slug = productRoot.dataset.slug;

  // Gallery
  const gallery = $('[data-gallery]', productRoot);
  if (gallery) {
    const main = $('[data-gallery-main]', gallery);
    const thumbs = $$('[data-gallery-thumb]', gallery);
    thumbs.forEach((thumb) => {
      thumb.addEventListener('click', () => {
        if (!main || thumb.classList.contains('is-active')) return;
        const src = thumb.dataset.src;
        const srcset = thumb.dataset.srcset;
        const alt = thumb.dataset.alt || '';
        if (src) main.setAttribute('src', src);
        if (srcset) main.setAttribute('srcset', srcset);
        main.setAttribute('alt', alt);
        thumbs.forEach((other) => {
          const active = other === thumb;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        if (!reduceMotion) {
          try {
            animate(main, { opacity: [0.25, 1] }, { duration: 0.4, ease: EASE });
          } catch {
            /* no-op */
          }
        }
      });
    });
  }

  // Finish selector
  const form = $('[data-product-form]', productRoot);
  if (!form) return;
  const finishCurrent = $('[data-finish-current]', form);
  const radios = $$('input[name="finish"]', form);
  const updateFinish = () => {
    const checked = radios.find((r) => r.checked);
    if (checked && finishCurrent) finishCurrent.textContent = checked.value;
  };
  radios.forEach((r) => r.addEventListener('change', updateFinish));
  updateFinish();

  // Quantity stepper
  const qtyWrap = $('[data-qty]', form);
  const qtyInput = $('[data-qty-input]', form);
  const clampQty = (value) => Math.min(9, Math.max(1, parseInt(value, 10) || 1));
  if (qtyInput) {
    const setQty = (value) => {
      qtyInput.value = String(clampQty(value));
    };
    const inc = $('[data-qty-inc]', qtyWrap || form);
    const dec = $('[data-qty-dec]', qtyWrap || form);
    if (inc) inc.addEventListener('click', () => setQty((parseInt(qtyInput.value, 10) || 1) + 1));
    if (dec) dec.addEventListener('click', () => setQty((parseInt(qtyInput.value, 10) || 1) - 1));
    qtyInput.addEventListener('change', () => setQty(qtyInput.value));
    qtyInput.addEventListener('blur', () => setQty(qtyInput.value));
  }

  // Add to bag
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const checked = radios.find((r) => r.checked);
    const finish = checked ? checked.value : '';
    const qty = clampQty(qtyInput ? qtyInput.value : 1);
    if (qtyInput) qtyInput.value = '1';
    addToBag(slug, finish, qty);
  });

  if (qtyInput) {
    // Reset only the product quantity after a successful add; keep 1 as the starting point.
    form.addEventListener('reset', () => setTimeout(updateFinish, 0));
  }
}

/* ------------------------------------------------------------------ */
/* Catalogue filter (Furniture / Objects)                              */
/* ------------------------------------------------------------------ */

function initCatalogueFilter() {
  const group = $('[data-filter-group]');
  if (!group) return;
  const buttons = $$('[data-filter-btn]', group);
  const cards = $$('[data-product-card]', group);
  const countEl = $('[data-filter-count]', group);
  const emptyEl = $('[data-filter-empty]', group);
  const grid = $('[data-filter-grid]', group) || $('.catalogue-grid', group);
  if (!buttons.length || !cards.length) return;

  const apply = (category, doAnimate = true) => {
    const isAll = category === 'All';
    let visible = 0;
    const shown = [];
    cards.forEach((card) => {
      const match = isAll || card.dataset.category === category;
      card.hidden = !match;
      if (match) {
        visible += 1;
        shown.push(card);
      }
    });
    buttons.forEach((btn) => {
      const active = btn.dataset.filterBtn === category;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (countEl) countEl.textContent = String(visible);
    if (emptyEl) emptyEl.hidden = visible !== 0;
    if (window.matchMedia('(max-width: 660px)').matches && grid) {
      // keep cards flush on small screens
      grid.style.maxWidth = isAll ? '' : '480px';
    }
    if (doAnimate && !reduceMotion && visible) {
      try {
        animate(shown, { opacity: [0, 1], y: [14, 0] }, { duration: 0.5, delay: stagger(0.045), ease: EASE });
      } catch {
        /* no-op */
      }
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => apply(btn.dataset.filterBtn));
  });
  const reset = $('[data-filter-reset]', group);
  if (reset) {
    reset.addEventListener('click', () => {
      const all = buttons.find((b) => b.dataset.filterBtn === 'All') || buttons[0];
      apply(all.dataset.filterBtn);
    });
  }
}

/* ------------------------------------------------------------------ */
/* Journal filter                                                      */
/* ------------------------------------------------------------------ */

function initJournalFilter() {
  const section = $('[data-article-filter]');
  if (!section) return;
  const buttons = $$('[data-article-filter-btn]', section);
  const featured = $('[data-journal-featured]', section);
  const cards = $$('[data-article-card]', section).filter((c) => !featured || !featured.contains(c));
  const countEl = $('[data-article-count]', section);
  const emptyEl = $('[data-article-empty]', section);
  if (!buttons.length) return;

  const apply = (category, doAnimate = true) => {
    const isAll = category === 'All';
    if (featured) featured.hidden = !isAll;
    let visible = 0;
    const shown = [];
    cards.forEach((card) => {
      const isDup = card.classList.contains('article-card--dup');
      let show;
      if (isAll) show = !isDup;
      else show = card.dataset.category === category;
      card.hidden = !show;
      if (show) {
        visible += 1;
        shown.push(card);
      }
    });
    buttons.forEach((btn) => {
      const active = btn.dataset.articleFilterBtn === category;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (countEl) countEl.textContent = String(isAll ? visible + 1 : visible);
    if (emptyEl) emptyEl.hidden = visible !== 0;
    if (doAnimate && !reduceMotion && shown.length) {
      try {
        animate(shown, { opacity: [0, 1], y: [16, 0] }, { duration: 0.55, delay: stagger(0.05), ease: EASE });
      } catch {
        /* no-op */
      }
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => apply(btn.dataset.articleFilterBtn));
  });
  const reset = $('[data-article-reset]', section);
  if (reset) {
    reset.addEventListener('click', () => {
      const all = buttons.find((b) => b.dataset.articleFilterBtn === 'All') || buttons[0];
      apply(all.dataset.articleFilterBtn);
    });
  }
}

/* ------------------------------------------------------------------ */
/* Contact page: URL prefill, bag prefill, service shortcuts           */
/* ------------------------------------------------------------------ */

const TOPIC_MAP = {
  general: 'General enquiry',
  interior: 'Private interior design',
  architecture: 'Architectural collaboration',
  hospitality: 'Hospitality spaces',
  bespoke: 'Bespoke furniture',
};

function initContact() {
  const form = $('[data-form="contact"]');
  if (!form) return;
  const select = form.querySelector('[name="topic"]');
  const message = form.querySelector('[name="message"]');

  const setTopic = (value) => {
    if (!select || !value) return;
    const options = Array.from(select.options);
    const match = options.find((o) => o.value === value || o.value.toLowerCase() === String(value).toLowerCase());
    if (match && match.value) {
      select.value = match.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  // Service shortcut buttons
  $$('[data-prefill-topic]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      setTopic(btn.dataset.prefillTopic);
      if (message) {
        try {
          message.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        } catch {
          /* no-op */
        }
        setTimeout(() => {
          try {
            message.focus({ preventScroll: true });
          } catch {
            message.focus();
          }
        }, reduceMotion ? 0 : 300);
      }
    });
  });

  // URL parameters: ?topic=…&piece=…#enquiry
  let params;
  try {
    params = new URLSearchParams(window.location.search);
  } catch {
    params = new URLSearchParams('');
  }
  const topicParam = (params.get('topic') || '').toLowerCase();
  const pieceParam = params.get('piece') || '';
  let prefilled = false;

  if (topicParam && TOPIC_MAP[topicParam]) setTopic(TOPIC_MAP[topicParam]);

  if (pieceParam) {
    const piece = bySlug.get(pieceParam);
    if (piece) {
      if (!topicParam && select) setTopic(TOPIC_MAP.bespoke);
      if (message && !message.value.trim()) {
        message.value = `I'm interested in ${piece.name}. Please advise on finishes, lead times and delivery.`;
        prefilled = true;
      }
    }
  }

  // Arriving from the bag: list the saved pieces in the message
  const hash = window.location.hash || '';
  if (!prefilled && hash.indexOf('#enquiry') === 0 && bag.length && message && !message.value.trim()) {
    const lines = bag
      .map((item) => {
        const p = bySlug.get(item.slug);
        if (!p) return '';
        const finish = item.finish ? ` (${item.finish})` : '';
        return `• ${p.name}${finish} × ${item.qty}`;
      })
      .filter(Boolean);
    if (lines.length) {
      message.value = `I'd like to enquire about the following pieces from my bag:\n${lines.join('\n')}`;
      if (!topicParam && select) setTopic(TOPIC_MAP.bespoke);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Forms (newsletter + contact) — client-side validation only          */
/* ------------------------------------------------------------------ */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function initForms() {
  // Newsletter
  $$('[data-form="newsletter"]').forEach((form) => {
    const input = form.querySelector('input[type="email"], input[name="email"]');
    const status = $('[data-form-status]', form);
    if (!input || !status) return;
    const showError = (message) => {
      input.setAttribute('aria-invalid', 'true');
      status.classList.remove('is-success');
      status.classList.add('is-error');
      status.textContent = message;
      try {
        input.focus({ preventScroll: true });
      } catch {
        input.focus();
      }
    };
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') {
        input.removeAttribute('aria-invalid');
        status.classList.remove('is-error');
        status.textContent = '';
      }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = input.value.trim();
      if (!value) {
        showError(t('form.required'));
        return;
      }
      if (!EMAIL_RE.test(value)) {
        showError(t('newsletter.error'));
        return;
      }
      input.removeAttribute('aria-invalid');
      status.classList.remove('is-error');
      status.classList.add('is-success');
      status.textContent = t('newsletter.success');
      form.reset();
    });
  });

  // Contact
  $$('[data-form="contact"]').forEach((form) => {
    const fields = ['name', 'email', 'topic', 'message'];
    const controls = {};
    fields.forEach((name) => {
      controls[name] = form.querySelector(`[name="${name}"]`);
    });
    const status = $('[data-form-status]', form);

    const errorEl = (name) => form.querySelector(`[data-error-for="${name}"]`);

    const clearError = (name) => {
      const control = controls[name];
      const err = errorEl(name);
      if (control) control.removeAttribute('aria-invalid');
      if (err) {
        err.hidden = true;
        err.textContent = '';
      }
      const wrap = control && control.closest('.field');
      if (wrap) wrap.classList.remove('has-error');
    };

    const showError = (name, message) => {
      const control = controls[name];
      const err = errorEl(name);
      if (control) control.setAttribute('aria-invalid', 'true');
      if (err) {
        err.hidden = false;
        err.textContent = message;
      }
      const wrap = control && control.closest('.field');
      if (wrap) wrap.classList.add('has-error');
    };

    fields.forEach((name) => {
      const control = controls[name];
      if (!control) return;
      const evt = control.tagName === 'SELECT' ? 'change' : 'input';
      control.addEventListener(evt, () => {
        if (control.getAttribute('aria-invalid') === 'true') clearError(name);
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      fields.forEach(clearError);
      if (status) {
        status.textContent = '';
        status.classList.remove('is-success', 'is-error');
      }
      let firstInvalid = null;
      const fail = (name, message) => {
        showError(name, message);
        if (!firstInvalid) firstInvalid = controls[name];
      };

      const nameVal = controls.name ? controls.name.value.trim() : '';
      if (controls.name && !nameVal) fail('name', t('form.required'));

      const emailVal = controls.email ? controls.email.value.trim() : '';
      if (controls.email) {
        if (!emailVal) fail('email', t('form.required'));
        else if (!EMAIL_RE.test(emailVal)) fail('email', t('form.emailInvalid'));
      }

      const topicVal = controls.topic ? controls.topic.value.trim() : '';
      if (controls.topic && !topicVal) fail('topic', t('form.required'));

      const messageVal = controls.message ? controls.message.value.trim() : '';
      if (controls.message && !messageVal) fail('message', t('form.required'));

      if (firstInvalid) {
        if (status) {
          status.classList.add('is-error');
          status.textContent = x('formCheck');
        }
        try {
          firstInvalid.focus({ preventScroll: false });
        } catch {
          firstInvalid.focus();
        }
        return;
      }

      if (status) {
        status.classList.remove('is-error');
        status.classList.add('is-success');
        status.textContent = t('form.success', { name: nameVal });
      }
      form.reset();
      fields.forEach(clearError);
    });
  });

  // Footer / CTA link that should focus the newsletter email field
  $$('[data-focus-newsletter]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const input = $('#newsletter-email');
      if (!input) return;
      try {
        input.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      } catch {
        /* no-op */
      }
      setTimeout(
        () => {
          try {
            input.focus({ preventScroll: true });
          } catch {
            input.focus();
          }
        },
        reduceMotion ? 0 : 350
      );
    });
  });
}

/* ------------------------------------------------------------------ */
/* Currency & language controls                                        */
/* ------------------------------------------------------------------ */

function initPreferences() {
  $$('[data-currency-select]').forEach((sel) => {
    sel.value = currency;
    sel.addEventListener('change', () => {
      currency = CURRENCIES[sel.value] ? sel.value : 'EUR';
      store.setRaw('aurelle.currency', currency);
      applyCurrency();
    });
  });

  $$('[data-language-select]').forEach((sel) => {
    sel.value = lang;
    sel.addEventListener('change', () => {
      lang = sel.value === 'da' ? 'da' : 'en';
      store.setRaw('aurelle.lang', lang);
      applyLanguage();
    });
  });
}

function applyLanguage() {
  doc.lang = lang === 'da' ? 'da' : 'en';
  const table = dict[lang] || {};

  $$('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key in table) el.textContent = table[key];
  });
  $$('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (key in table) el.setAttribute('placeholder', table[key]);
  });
  $$('[data-i18n-aria]').forEach((el) => {
    const key = el.dataset.i18nAria;
    if (key in table) el.setAttribute('aria-label', table[key]);
  });
  $$('[data-language-select]').forEach((sel) => {
    sel.value = lang;
  });

  // Dynamic surfaces re-render in the current language
  safe(renderFavs);
  safe(renderBag);
  safe(() => renderSearch(lastSearchQuery));
}

/* ------------------------------------------------------------------ */
/* Page transitions (same-origin internal links, not reduced motion)   */
/* ------------------------------------------------------------------ */

function initPageTransitions() {
  if (reduceMotion) return;
  const veil = document.createElement('div');
  veil.className = 'page-transition';
  veil.setAttribute('aria-hidden', 'true');
  veil.innerHTML = '<span class="page-transition__mark">AURELLE</span>';
  document.body.appendChild(veil);

  let navigating = false;
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    const a = target.closest('a[href]');
    if (!a) return;
    if (a.target && a.target !== '_self') return;
    if (a.hasAttribute('download')) return;
    if (a.closest('dialog')) return;
    const raw = a.getAttribute('href') || '';
    if (!raw || raw.startsWith('#') || /^(mailto|tel|javascript|data):/i.test(raw)) return;

    let url;
    try {
      url = new URL(a.href, window.location.href);
    } catch {
      return;
    }
    if (url.origin !== window.location.origin) return;
    if (!/^https?:$/.test(url.protocol)) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return;
    if (navigating) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    navigating = true;
    veil.style.visibility = 'visible';
    veil.style.pointerEvents = 'auto';
    try {
      animate(veil, { opacity: [0, 1] }, { duration: 0.2, ease: 'easeOut' });
    } catch {
      veil.style.opacity = '1';
    }
    setTimeout(() => {
      window.location.href = url.href;
    }, 220);
  });

  window.addEventListener('pageshow', () => {
    navigating = false;
    veil.style.visibility = '';
    veil.style.pointerEvents = '';
    veil.style.opacity = '';
  });
}

/* ------------------------------------------------------------------ */
/* Hero entrance + intro preloader                                     */
/* ------------------------------------------------------------------ */

function startHeroEntrance(baseDelay = 0) {
  if (reduceMotion) return;
  const hero = $('[data-hero]');
  if (!hero) return;
  const lines = $$('[data-hero-line]', hero);
  const items = $$('[data-hero-item]', hero);
  const media = $('.hero__media img', hero);

  // Set the start frame inline before the intro classes are removed.
  lines.forEach((line) => {
    line.style.transform = 'translateY(112%)';
  });
  items.forEach((item) => {
    item.style.opacity = '0';
  });

  const begin = () => {
    try {
      if (media) {
        // One timeline with the linen dissolve: the room settles as the scrim clears.
        animate(
          media,
          { scale: [1.06, 1.03] },
          { duration: INTRO_EXIT_MS / 1000, ease: INTRO_EXIT_EASE }
        );
      }
    } catch {
      if (media) media.style.transform = '';
    }

    // The headline rises a beat after the scrim begins to clear, while the
    // intro wordmark is already fading, so the two titles never fight.
    if (lines.length) {
      setTimeout(() => {
        try {
          animate(lines, { y: ['112%', '0%'] }, { duration: 1.05, delay: stagger(0.085), ease: EASE });
        } catch {
          lines.forEach((line) => {
            line.style.transform = '';
          });
        }
      }, (baseDelay + 0.2) * 1000);
    }
  };

  if (baseDelay > 0) setTimeout(begin, baseDelay * 1000);
  else begin();

  if (items.length) {
    setTimeout(() => {
      try {
        animate(items, { opacity: [0, 1], y: [14, 0] }, { duration: 0.85, delay: stagger(0.07), ease: EASE });
      } catch {
        items.forEach((item) => {
          item.style.opacity = '';
          item.style.transform = '';
        });
      }
    }, (baseDelay + 0.42) * 1000);
  }
}

function initIntro() {
  const html = doc;
  const intro = document.getElementById('intro');

  if (!html.classList.contains('intro-pending') || !intro) {
    // No intro this session. Make sure nothing lingers.
    html.classList.remove('intro-pending', 'intro-lock');
    return;
  }

  const veil = $('[data-intro-veil]', intro);
  const wordmark = $('[data-intro-wordmark]', intro);
  const caption = $('[data-intro-caption]', intro);
  const progress = $('[data-intro-progress]', intro);
  const bar = $('[data-intro-line]', intro);
  const skipBtn = $('[data-intro-skip]', intro);

  const MIN_MS = 560;
  const CAP_MS = 1000; // hard ceiling for loading; exit ≈ 1.03s → ≤ 2.5s overall
  const EXIT_MS = INTRO_EXIT_MS;
  const start = performance.now();

  let done = false;
  let heroStarted = false;
  let raf = 0;
  let loaded = 0;

  // Real loading milestones: fonts, first hero image, window load.
  const tasks = [];
  if (document.fonts && document.fonts.ready) {
    tasks.push(
      document.fonts.ready.then(
        () => {},
        () => {}
      )
    );
  } else {
    tasks.push(Promise.resolve());
  }
  const heroImg = $('.hero__media img, .page-hero__media img');
  if (heroImg) {
    tasks.push(
      new Promise((resolve) => {
        if (heroImg.complete && heroImg.naturalWidth > 0) {
          resolve();
          return;
        }
        const finish = () => resolve();
        heroImg.addEventListener('load', finish, { once: true });
        heroImg.addEventListener('error', finish, { once: true });
      })
    );
  }
  tasks.push(
    new Promise((resolve) => {
      if (document.readyState === 'complete') resolve();
      else window.addEventListener('load', resolve, { once: true });
    })
  );
  const total = tasks.length;
  tasks.forEach((p) => p.then(() => { loaded += 1; }));

  const paint = (value) => {
    const v = Math.max(0, Math.min(1, value));
    if (bar) bar.style.transform = `scaleX(${v.toFixed(4)})`;
  };
  paint(0);

  let shown = 0;

  const cleanup = () => {
    window.removeEventListener('keydown', onKey, true);
    if (skipBtn) skipBtn.removeEventListener('click', onSkip);
  };

  function launchHero(delay = 0) {
    if (heroStarted) return;
    heroStarted = true;
    startHeroEntrance(delay);
  }

  function end(runHero = true) {
    if (runHero) launchHero(0);
    html.classList.remove('intro-pending', 'intro-lock');
    intro.classList.remove('is-leaving');
    intro.setAttribute('aria-hidden', 'true');
    window.dispatchEvent(new CustomEvent('aurelle:intro-done'));
  }

  function finish(withExit) {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    cleanup();
    try {
      sessionStorage.setItem('aurelle.introSeen', '1');
    } catch {
      /* storage unavailable */
    }
    if (!withExit || reduceMotion) {
      end(true);
      return;
    }

    paint(1);
    intro.classList.add('is-leaving');
    // Hero starts arriving on the same beat as the dissolve, so the headline
    // is already rising while the linen is still half visible.
    launchHero(0);

    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      end(false);
    };

    const header = $('[data-site-header]');
    const uiFade = [progress, skipBtn].filter(Boolean);
    const wordFade = [wordmark, caption].filter(Boolean);
    try {
      if (header) {
        animate(header, { opacity: [0, 1] }, { duration: 0.65, delay: 0.14, ease: EASE });
      }
      if (uiFade.length) {
        animate(uiFade, { opacity: [1, 0] }, { duration: 0.3, delay: 0.04, ease: EASE_IN });
      }
      if (wordFade.length) {
        // The wordmark lingers a beat as the room emerges, then dissolves into it.
        animate(wordFade, { opacity: [1, 0], y: [0, -10] }, { duration: 0.32, delay: 0.1, ease: EASE_IN });
      }
      const dissolve = veil
        ? animate(
            veil,
            { y: [0, -56], opacity: [1, 0] },
            { duration: EXIT_MS / 1000, ease: INTRO_EXIT_EASE }
          )
        : null;
      setTimeout(settle, EXIT_MS + 80);
      if (dissolve && dissolve.finished && typeof dissolve.finished.then === 'function') {
        dissolve.finished.then(settle).catch(settle);
      }
    } catch {
      settle();
    }
  }

  function onSkip(e) {
    if (e) e.preventDefault();
    finish(false);
  }

  function onKey(e) {
    if (e.key === 'Escape' || e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      e.stopPropagation();
      finish(false);
    }
  }

  if (skipBtn) skipBtn.addEventListener('click', onSkip);
  window.addEventListener('keydown', onKey, true);

  const loop = (now) => {
    if (done) return;
    const elapsed = now - start;
    const loadTarget = loaded >= total ? 1 : loaded / total + 0.06;
    const timeFloor = Math.min(0.92, (elapsed / MIN_MS) * 0.9);
    const target = Math.max(loadTarget, timeFloor);
    shown += (target - shown) * 0.085;
    if (shown > 0.995) shown = 1;
    paint(shown);

    const loadedAndRested = loaded >= total && elapsed >= MIN_MS && shown >= 0.97;
    if (loadedAndRested || elapsed >= CAP_MS) {
      finish(true);
      return;
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

function init() {
  safe(initHeader);
  safe(initDialogs);
  safe(initSearch);
  safe(initProduct);
  safe(initCatalogueFilter);
  safe(initJournalFilter);
  safe(initAccordions);
  safe(initContact);
  safe(initForms);
  safe(initPreferences);
  safe(applyLanguage);
  safe(applyCurrency);
  safe(syncFavUI);
  safe(syncBagUI);
  safe(initReveals);
  safe(initCraftScroll);
  safe(initPageTransitions);
  safe(initIntro);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
