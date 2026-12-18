/**
 * AURELLE — Detail page templates: product, project (space), journal article.
 */
import { products, projects, journal, brand } from './data.mjs';
import { icons, esc } from './layout.mjs';
import { f, SIZES, priceTag, textLink, crumbs, mediaHero, productCard, articleCard, accordion } from './ui.mjs';

const prefix = '../';

function jsonLd(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

/* ================================================================== */
/* PRODUCT                                                             */
/* ================================================================== */

export function productPage(product) {
  const pool = products.filter((p) => p.slug !== product.slug);
  const same = pool.filter((p) => p.collection === product.collection);
  const other = pool.filter((p) => p.collection !== product.collection);
  const related = [...same.slice(0, 2), ...other.slice(0, 1)];
  const collectionHref = product.collection === 'furniture' ? 'furniture.html' : 'objects.html';
  const collectionCrumbKey = product.collection === 'furniture' ? 'Furniture' : 'Objects';
  const [first] = product.images;

  const srcset = (base) =>
    `${prefix}assets/images/${base}-800.webp 800w, ${prefix}assets/images/${base}-1400.webp 1400w`;

  const thumbs = product.images
    .map(
      (im, i) => `
          <button class="product-thumb${i === 0 ? ' is-active' : ''}" type="button" data-gallery-thumb data-src="${prefix}assets/images/${im.base}-800.webp" data-srcset="${srcset(im.base)}" data-alt="${esc(im.alt)}" aria-label="Show image ${i + 1} of ${product.images.length}" aria-pressed="${i === 0}">
            <span class="media" style="--ratio: 4 / 5"><img src="${prefix}assets/images/${im.base}-800.webp" alt="" width="800" height="1000" loading="lazy" decoding="async"></span>
          </button>`
    )
    .join('');

  const details = accordion(
    'product-details',
    [
      {
        title: 'Description',
        open: true,
        html: product.description.map((p) => `<p>${esc(p)}</p>`).join(''),
      },
      {
        title: 'Materials & care',
        html: `<dl class="detail-list">
          <div><dt>Material</dt><dd>${esc(product.material)}</dd></div>
          <div><dt>Finishes</dt><dd>${product.finishes.map(esc).join('<br>')}</dd></div>
          <div><dt>Care</dt><dd>${esc(product.care)}</dd></div>
        </dl>`,
      },
      {
        title: 'Dimensions & delivery',
        html: `<dl class="detail-list">
          <div><dt>Dimensions</dt><dd>${esc(product.dimensions)}</dd></div>
          <div><dt>Details</dt><dd>${esc(product.detail)}</dd></div>
          <div><dt>Delivery</dt><dd>Made to order in 8–12 weeks. White-glove delivery is available across the 12 countries we serve, with placement in your room. This concept site does not process orders or payments.</dd></div>
        </dl>`,
      },
      {
        title: 'Bespoke options',
        html: `<p>Every piece can be adapted in dimension, timber or textile, and our Copenhagen atelier accepts a small number of fully bespoke commissions each season. Tell us about your room and we will advise on what is possible.</p>
          <p>${textLink(`${prefix}contact.html?topic=bespoke&amp;piece=${product.slug}#enquiry`, 'Request a bespoke version')}</p>`,
      },
    ],
    { single: false, heading: 'h2' }
  );

  const headExtra = jsonLd({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.short,
    material: product.material,
    brand: { '@type': 'Brand', name: brand.name },
    image: `${prefix}assets/images/${first.base}-1400.webp`,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'EUR',
      price: product.price,
      availability: 'https://schema.org/InStock',
    },
  });

  const main = `
<main id="main">
  <div class="container product-crumbs">
    ${crumbs(prefix, [
      { label: 'Home', href: 'index.html' },
      { label: collectionCrumbKey, href: collectionHref },
      { label: product.name },
    ])}
  </div>

  <section class="section section--flush-top product-top" data-product-root data-slug="${product.slug}" aria-label="${esc(product.name)}">
    <div class="container product-layout">
      <div class="product-gallery" data-gallery>
        <div class="media product-gallery__main" style="--ratio: 4 / 5">
          <img data-gallery-main src="${prefix}assets/images/${first.base}-800.webp" srcset="${srcset(first.base)}" sizes="(max-width: 960px) 100vw, 52vw" alt="${esc(first.alt)}" width="1400" height="1750" loading="eager" fetchpriority="high" decoding="async">
        </div>
        <div class="product-gallery__thumbs" role="group" aria-label="Product images">${thumbs}
        </div>
      </div>

      <div class="product-info">
        <p class="eyebrow reveal">${esc(product.collectionName)} · ${esc(product.category)}</p>
        <h1 class="display display--xl reveal" data-reveal-delay="1">${esc(product.name)}</h1>
        <p class="product-info__price reveal">${priceTag(product.price)}</p>
        <p class="product-info__material">${esc(product.material)}</p>
        <p class="lede product-info__short">${esc(product.short)}</p>

        <form class="product-form" data-product-form novalidate>
          <fieldset class="finish-group">
            <legend class="field__label"><span data-i18n="product.finishes">Available finishes</span> <span class="finish-group__current" data-finish-current>${esc(product.finishes[0])}</span></legend>
            <div class="finish-options">
              ${product.finishes
                .map(
                  (finish, i) => `
              <label class="finish-option">
                <input type="radio" name="finish" value="${esc(finish)}"${i === 0 ? ' checked' : ''}>
                <span>${esc(finish)}</span>
              </label>`
                )
                .join('')}
            </div>
          </fieldset>

          <div class="product-form__row">
            <div class="qty" data-qty>
              <span class="field__label" id="qty-label"><span data-i18n="bag.quantity">Quantity</span></span>
              <div class="qty__controls">
                <button class="qty__btn" type="button" data-qty-dec aria-label="Decrease quantity">−</button>
                <input class="qty__input" type="number" name="qty" value="1" min="1" max="9" step="1" inputmode="numeric" aria-labelledby="qty-label" data-qty-input>
                <button class="qty__btn" type="button" data-qty-inc aria-label="Increase quantity">+</button>
              </div>
            </div>
            <button class="btn btn--primary product-form__add" type="submit"><span data-i18n="product.addToBag">Add to Bag</span>${icons.bag}</button>
          </div>

          <div class="product-form__links">
            <button class="fav-link" type="button" data-fav-toggle="${product.slug}" aria-pressed="false">
              <span class="fav-link__icon" aria-hidden="true">${icons.heart}</span>
              <span data-fav-text-off data-i18n="product.save">Save to favourites</span>
              <span data-fav-text-on data-i18n="product.saved" hidden>Saved to favourites</span>
            </button>
            <a class="text-link" href="${prefix}contact.html?topic=bespoke&amp;piece=${product.slug}#enquiry"><span data-i18n="product.enquire">Enquire about this piece</span>${icons.arrow}</a>
          </div>
        </form>

        <ul class="product-points">
          <li>Made to order in Copenhagen · 8–12 weeks</li>
          <li>White-glove delivery across 12 countries</li>
          <li>Hand-finished with natural oils and waxes</li>
        </ul>
        <p class="form-note product-note" data-i18n="product.demoNote">Concept site — prices are indicative and shown in your selected currency.</p>

        <div class="product-details">
          ${details}
        </div>
      </div>
    </div>
  </section>

  <section class="section section--cream" aria-labelledby="related-title">
    <div class="container">
      <header class="section-head reveal">
        <div class="section-head__title">
          <p class="eyebrow">The Collection</p>
          <h2 class="display display--lg" id="related-title"><span data-i18n="product.related">You may also like</span></h2>
        </div>
        <div class="section-head__aside">
          ${textLink(`${prefix}${collectionHref}`, `View all ${product.collection === 'furniture' ? 'furniture' : 'objects'}`)}
        </div>
      </header>
      <div class="grid grid--3" data-stagger>
        ${related.map((p, i) => productCard(prefix, p, { index: i + 1, sizes: SIZES.card3 })).join('')}
      </div>
    </div>
  </section>
</main>`;

  return {
    title: product.name,
    description: `${product.name} by AURELLE — ${product.short} ${product.material}.`,
    depth: 1,
    current: product.collection === 'furniture' ? 'furniture' : 'objects',
    overlay: false,
    main,
    headExtra,
  };
}

/* ================================================================== */
/* PROJECT (SPACE)                                                     */
/* ================================================================== */

export function projectPage(project) {
  const idx = projects.findIndex((p) => p.slug === project.slug);
  const others = [projects[(idx + 1) % projects.length], projects[(idx + 2) % projects.length]];

  const gallery = project.images
    .slice(1)
    .map(
      (im, i) => `
        <figure class="project-gallery__item${i === 0 ? '' : ' project-gallery__item--offset'} reveal"${i ? ' data-reveal-delay="1"' : ''}>
          ${f(prefix, im.base, { alt: im.alt, ratio: '4 / 5', sizes: '(max-width: 800px) 100vw, 46vw' })}
        </figure>`
    )
    .join('');

  const main = `
<main id="main">
  <section class="page-hero page-hero--project" data-hero aria-labelledby="page-title">
    ${mediaHero(prefix, project.images[0].base, { alt: project.images[0].alt, position: 'center 55%' })}
    <div class="page-hero__scrim" aria-hidden="true"></div>
    <div class="container page-hero__content">
      ${crumbs(prefix, [{ label: 'Home', href: 'index.html' }, { label: 'Spaces', href: 'spaces.html' }, { label: project.title }], { light: true })}
      <p class="eyebrow" data-hero-item>${esc(project.category)} · ${esc(project.year)}</p>
      <h1 class="display display--2xl" id="page-title" data-hero-item>${esc(project.title)}</h1>
      <dl class="project-meta" data-hero-item>
        <div><dt data-i18n="spaces.location">Location</dt><dd>${esc(project.location)}</dd></div>
        <div><dt data-i18n="spaces.category">Category</dt><dd>${esc(project.category)}</dd></div>
        <div><dt data-i18n="spaces.year">Year</dt><dd>${esc(project.year)}</dd></div>
      </dl>
    </div>
  </section>

  <section class="section section--tight" aria-label="Project summary">
    <div class="container container--medium">
      <p class="display display--md project-summary reveal">${esc(project.summary)}</p>
    </div>
  </section>

  <section class="section section--tight project-body" aria-label="About the project">
    <div class="container project-grid">
      <div class="project-narrative reveal">
        ${project.description.map((p) => `<p>${esc(p)}</p>`).join('')}
      </div>
      <aside class="project-approach reveal" data-reveal-delay="1" aria-label="Materials and approach">
        <p class="eyebrow" data-i18n="spaces.approach">Materials &amp; approach</p>
        <dl class="approach-list">
          ${project.approach.map((row) => `<div><dt>${esc(row.label)}</dt><dd>${esc(row.text)}</dd></div>`).join('')}
        </dl>
        <a class="btn btn--outline" href="${prefix}contact.html?topic=interior#enquiry"><span data-i18n="spaces.cta">Start a project</span>${icons.arrow}</a>
      </aside>
    </div>
  </section>

  <section class="section section--tight project-gallery" aria-label="Project gallery">
    <div class="container project-gallery__grid">
      ${gallery}
    </div>
  </section>

  <section class="section section--cream" aria-labelledby="other-spaces-title">
    <div class="container">
      <header class="section-head reveal">
        <div class="section-head__title">
          <p class="eyebrow">Other Spaces</p>
          <h2 class="display display--lg" id="other-spaces-title">More rooms, quietly <em>considered.</em></h2>
        </div>
        <div class="section-head__aside">
          ${textLink(`${prefix}spaces.html`, 'View all spaces')}
        </div>
      </header>
      <div class="grid grid--2" data-stagger>
        ${others
          .map(
            (p) => `
        <article class="project-card stagger-item">
          <a class="project-card__media" href="${prefix}spaces/${p.slug}.html" aria-label="View ${esc(p.title)}">
            ${f(prefix, p.images[0].base, { alt: p.images[0].alt, ratio: '4 / 3', sizes: '(max-width: 800px) 100vw, 46vw', className: 'zoom-frame' })}
          </a>
          <div class="project-card__body">
            <p class="eyebrow">${esc(p.category)} · ${esc(p.location)} · ${esc(p.year)}</p>
            <h3 class="display display--md"><a href="${prefix}spaces/${p.slug}.html">${esc(p.title)}</a></h3>
            <p>${esc(p.summary)}</p>
          </div>
        </article>`
          )
          .join('')}
      </div>
    </div>
  </section>

  <section class="cta-band" aria-labelledby="project-cta-title">
    <div class="container cta-band__inner reveal">
      <p class="eyebrow">Your Space</p>
      <h2 class="display display--xl" id="project-cta-title">Imagine your room, <em>quietly resolved.</em></h2>
      <p class="cta-band__text">Share a few details about your space and how you would like to live in it. We will arrange a first conversation, in person or by call.</p>
      <div class="cta-band__actions">
        <a class="btn btn--light" href="${prefix}contact.html?topic=interior#enquiry"><span>Begin a project</span>${icons.arrow}</a>
        <a class="btn btn--ghost-light" href="${prefix}spaces.html"><span>Back to Spaces</span></a>
      </div>
    </div>
  </section>
</main>`;

  return {
    title: project.title,
    description: `${project.title} — ${project.category} in ${project.location} by AURELLE. ${project.summary}`,
    depth: 1,
    current: 'spaces',
    overlay: true,
    main,
  };
}

/* ================================================================== */
/* JOURNAL ARTICLE                                                     */
/* ================================================================== */

export function articlePage(article) {
  const idx = journal.findIndex((a) => a.slug === article.slug);
  const related = [1, 2, 3].map((k) => journal[(idx + k) % journal.length]);

  const paragraphs = article.body
    .map(
      (p, i) => `<p${i === 0 ? ' class="article-body__first"' : ''}>${esc(p)}</p>`
    )
    .join('');

  const inlineImage = article.image2
    ? `<figure class="article-inline">
        ${f(prefix, article.image2, { alt: article.image2Alt, ratio: '3 / 2', sizes: '(max-width: 820px) 100vw, 760px' })}
        <figcaption>${esc(article.image2Alt)}</figcaption>
      </figure>`
    : '';

  const main = `
<main id="main">
  <article>
    <header class="article-head">
      <div class="container container--medium">
        ${crumbs(prefix, [{ label: 'Home', href: 'index.html' }, { label: 'Journal', href: 'journal.html' }, { label: article.category }])}
        <p class="eyebrow">Journal · ${esc(article.category)}</p>
        <h1 class="display display--2xl">${esc(article.title)}</h1>
        <p class="article-head__meta">
          <time datetime="${article.date}">${esc(article.dateDisplay)}</time>
          <span aria-hidden="true">·</span>
          <span>${esc(article.readTime)}</span>
          <span aria-hidden="true">·</span>
          <span>By AURELLE Editorial</span>
        </p>
      </div>
    </header>

    <figure class="article-lead">
      <div class="container">
        ${f(prefix, article.image, { alt: article.imageAlt, ratio: '16 / 9', sizes: '(max-width: 1480px) 100vw, 1400px', eager: true })}
      </div>
    </figure>

    <div class="section section--tight article-body">
      <div class="container container--narrow">
        <p class="lede article-body__lede">${esc(article.excerpt)}</p>
        ${paragraphs}
        ${inlineImage}
        <footer class="article-footer">
          <div class="article-footer__author">
            <span class="signature__mark" aria-hidden="true">AU</span>
            <div><strong>AURELLE Editorial</strong><span>Copenhagen</span></div>
          </div>
          ${textLink(`${prefix}journal.html`, 'Back to the Journal')}
        </footer>
      </div>
    </div>
  </article>

  <section class="section section--cream" aria-labelledby="related-title">
    <div class="container">
      <header class="section-head reveal">
        <div class="section-head__title">
          <p class="eyebrow">Continue Reading</p>
          <h2 class="display display--lg" id="related-title">More from the <em>Journal.</em></h2>
        </div>
        <div class="section-head__aside">
          ${textLink(`${prefix}journal.html`, 'View all essays')}
        </div>
      </header>
      <div class="grid grid--3" data-stagger>
        ${related.map((a) => articleCard(prefix, a, { sizes: SIZES.card3 })).join('')}
      </div>
    </div>
  </section>
</main>`;

  return {
    title: article.title,
    description: article.excerpt,
    depth: 1,
    current: 'journal',
    overlay: false,
    main,
  };
}
