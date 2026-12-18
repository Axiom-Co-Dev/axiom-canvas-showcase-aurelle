/**
 * AURELLE — Shared UI fragments used across page templates.
 */
import { icons, esc, frame, img } from './layout.mjs';

/** Widths actually produced by scripts/prepare-assets.mjs for each image base. */
export const BASE_WIDTHS = {
  hero: [1000, 1600, 2400],
  'editorial-sideboard': [900, 1600],
  'spaces-sofa': [900, 1600],
  'craft-swatches': [900, 1600],
  'craft-studio': [900, 1600],
  'craft-measure': [900, 1600],
  'craft-walnut': [900, 1600],
  'light-linen': [900, 1600],
  'light-sheer': [900, 1600],
  'light-shadow': [900, 1600],
  'stillness-bed': [900, 1600],
  coast: [900, 1600],
};

export const SIZES = {
  card4: '(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 25vw',
  card3: '(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw',
  card2: '(max-width: 860px) 100vw, 50vw',
  wide: '(max-width: 900px) 100vw, 86vw',
  full: '100vw',
};

/** Image frame with the correct generated srcset widths for its base name. */
export function f(prefix, base, opts = {}) {
  return frame(prefix, base, { widths: BASE_WIDTHS[base] || [800, 1400], ...opts });
}

export function priceTag(value, prefix = '') {
  return `<span class="price" data-price="${value}">€${Number(value).toLocaleString('en-US')}</span>`;
}

export function textLink(href, label, { light = false, className = '', attrs = '' } = {}) {
  return `<a class="text-link${light ? ' text-link--light' : ''}${className ? ` ${className}` : ''}" href="${href}"${attrs ? ` ${attrs}` : ''}><span>${label}</span>${icons.arrow}</a>`;
}

export function crumbs(prefix, items, { light = false } = {}) {
  const li = items
    .map((item, i) => {
      const last = i === items.length - 1;
      if (last) return `<li aria-current="page">${esc(item.label)}</li>`;
      return `<li><a href="${prefix}${item.href}">${esc(item.label)}</a></li>`;
    })
    .join('');
  return `<nav class="breadcrumb${light ? ' breadcrumb--light' : ''}" aria-label="Breadcrumb"><ol>${li}</ol></nav>`;
}

export function pageHead(prefix, { crumb, eyebrow, title, lede, extra = '' }) {
  return `
<section class="page-head">
  <div class="container">
    ${crumb ? crumbs(prefix, crumb) : ''}
    <div class="page-head__grid">
      <div class="page-head__title reveal">
        <p class="eyebrow">${eyebrow}</p>
        <h1 class="display display--2xl">${title}</h1>
      </div>
      ${lede ? `<div class="page-head__aside reveal" data-reveal-delay="1"><p class="lede">${lede}</p>${extra}</div>` : ''}
    </div>
  </div>
</section>`;
}

const AVIF_HEROES = new Set(['coast', 'light-sheer', 'stillness-bed', 'spaces-sofa', 'craft-studio']);

export function mediaHero(prefix, base, { alt, eager = true, position = 'center' } = {}) {
  const widths = BASE_WIDTHS[base] || [800, 1400];
  const avifWidths = base === 'coast' ? [750, 1200, 1600] : widths;
  const avif = AVIF_HEROES.has(base)
    ? `<source type="image/avif" srcset="${avifWidths.map((w) => `${prefix}assets/images/${base}-${w}.avif ${w}w`).join(', ')}" sizes="100vw">`
    : '';
  return `<div class="page-hero__media"><picture>${avif}<img src="${prefix}assets/images/${base}-${widths[0]}.webp" srcset="${widths
    .map((w) => `${prefix}assets/images/${base}-${w}.webp ${w}w`)
    .join(', ')}" sizes="100vw" alt="${esc(alt)}" style="object-position:${position}" ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture></div>`;
}

/* ------------------------------------------------------------------ */
/* Cards                                                               */
/* ------------------------------------------------------------------ */

export function productCard(prefix, product, opts = {}) {
  const {
    index = 0,
    ratio = '4 / 5',
    showTag = true,
    sizes = SIZES.card4,
    stagger = true,
    heading = 'h3',
    eager = false,
  } = opts;
  const href = `${prefix}products/${product.slug}.html`;
  const cover = product.images[0];
  return `
<article class="product-card${stagger ? ' stagger-item' : ''}" data-product-card data-slug="${product.slug}" data-category="${esc(product.category)}">
  <div class="product-card__media">
    <a class="product-card__link" href="${href}" aria-label="View ${esc(product.name)}">
      ${f(prefix, cover.base, { alt: cover.alt, ratio, sizes, eager, className: 'product-card__frame' })}
    </a>
    ${showTag ? `<span class="tag">${esc(product.category)}</span>` : ''}
    <button class="fav-btn" type="button" data-fav-toggle="${product.slug}" aria-pressed="false" aria-label="Save ${esc(product.name)} to favourites">${icons.heart}</button>
  </div>
  <div class="product-card__meta">
    <div class="product-card__top">
      <${heading} class="product-card__title"><a href="${href}">${esc(product.name)}</a></${heading}>
      <span class="product-card__idx" aria-hidden="true">${String(index).padStart(2, '0')}</span>
    </div>
    <p class="product-card__sub">${esc(product.material)}</p>
    <p class="product-card__price">${priceTag(product.price)}</p>
  </div>
</article>`;
}

export function articleCard(prefix, article, opts = {}) {
  const { stagger = true, featured = false, heading = 'h3', sizes = SIZES.card3, eager = false } = opts;
  const href = `${prefix}journal/${article.slug}.html`;
  return `
<article class="article-card${featured ? ' article-card--featured' : ''}${stagger ? ' stagger-item' : ''}" data-article-card data-category="${esc(article.category)}">
  <a class="article-card__media" href="${href}" aria-label="Read ${esc(article.title)}">
    ${f(prefix, article.image, { alt: article.imageAlt, ratio: featured ? '16 / 9' : '4 / 3', sizes: featured ? SIZES.wide : sizes, eager, className: 'article-card__frame' })}
  </a>
  <div class="article-card__body">
    <p class="article-card__meta"><span>${esc(article.category)}</span><span aria-hidden="true">·</span><time datetime="${article.date}">${esc(article.dateDisplay)}</time></p>
    <${heading} class="article-card__title"><a href="${href}">${esc(article.title)}</a></${heading}>
    <p class="article-card__excerpt">${esc(article.excerpt)}</p>
    <span class="text-link article-card__more" aria-hidden="true"><span data-i18n="journal.read">Read article</span>${icons.arrow}</span>
  </div>
</article>`;
}

/* ------------------------------------------------------------------ */
/* Accordion                                                           */
/* ------------------------------------------------------------------ */

export function accordion(id, items, { single = false, heading = 'h3' } = {}) {
  const rows = items
    .map((item, i) => {
      const open = item.open === true;
      const panelId = `${id}-panel-${i}`;
      const btnId = `${id}-trigger-${i}`;
      return `
  <div class="accordion__item${open ? ' is-open' : ''}">
    <${heading} class="accordion__heading">
      <button class="accordion__trigger" type="button" id="${btnId}" aria-expanded="${open}" aria-controls="${panelId}" data-accordion-trigger>
        <span class="accordion__label">${esc(item.title)}</span>
        <span class="accordion__icon" aria-hidden="true">${icons.plus}</span>
      </button>
    </${heading}>
    <div class="accordion__panel" id="${panelId}" role="region" aria-labelledby="${btnId}" data-accordion-panel${open ? '' : ' hidden'}>
      <div class="accordion__content">${item.html}</div>
    </div>
  </div>`;
    })
    .join('');
  return `<div class="accordion" data-accordion${single ? ' data-accordion-single' : ''}>${rows}\n</div>`;
}
