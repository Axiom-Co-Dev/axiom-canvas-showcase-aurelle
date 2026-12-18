/**
 * AURELLE — Page templates (primary pages & listings).
 * Each function returns the props consumed by htmlShell() in scripts/build.mjs.
 */
import {
  brand,
  stats,
  services,
  products,
  projects,
  journal,
  collections,
  testimonials,
  founder,
  servicesFAQ,
} from './data.mjs';
import { icons, esc } from './layout.mjs';
import {
  f,
  SIZES,
  priceTag,
  textLink,
  crumbs,
  pageHead,
  mediaHero,
  productCard,
  articleCard,
  accordion,
} from './ui.mjs';

const furniture = products.filter((p) => p.collection === 'furniture');
const objects = products.filter((p) => p.collection === 'objects');

/* ================================================================== */
/* HOME                                                                */
/* ================================================================== */

const craftSteps = [
  {
    title: 'Material first',
    image: 'craft-walnut',
    alt: 'A stack of pale books resting against warm walnut grain in soft light.',
    text: 'We begin at the timber yard and the quarry, choosing boards and blocks for grain, tone and the way they will age. Nothing is stained into uniformity; every surface is allowed to remain itself.',
  },
  {
    title: 'Measured by hand',
    image: 'craft-measure',
    alt: 'Rulers, a folding rule and measuring tape laid out on a wooden workbench.',
    text: 'Boards are rested, marked and cut with patience. Joints are fitted dry, checked by hand and by eye, and only then glued — the quiet precision that lets a table stand without movement for a lifetime.',
  },
  {
    title: 'Finished by touch',
    image: 'craft-oak',
    alt: 'Pale oak with natural grain and neutral tones, softly lit.',
    text: 'Surfaces are sanded through finer and finer grits, then sealed with natural oil or wax in thin passes. The finish protects the timber without hiding its pores, so it can breathe and be repaired by hand.',
  },
  {
    title: 'Placed with care',
    image: 'craft-swatches',
    alt: 'A designer matching finish samples to an architectural floor plan.',
    text: 'Before a piece is wrapped, it is inspected in daylight, photographed and recorded. Then our logistics partners deliver it to your room — placed, unwrapped and ready to live with.',
  },
];

function homePage() {
  const prefix = '';
  const heroImg = `<img src="assets/images/hero-1000.webp" srcset="assets/images/hero-1000.webp 1000w, assets/images/hero-1600.webp 1600w, assets/images/hero-2400.webp 2400w" sizes="100vw" alt="A greige linen sofa and honed travertine coffee table in a warm, minimalist living room." width="2400" height="1600" loading="eager" fetchpriority="high" decoding="async">`;

  const craft = craftSteps
    .map(
      (step, i) => `
        <li class="craft__step" data-craft-step>
          <figure class="craft__figure">
            ${f(prefix, step.image, { alt: step.alt, ratio: '4 / 3', sizes: '(max-width: 960px) 100vw, 46vw' })}
          </figure>
          <div class="craft__step-body">
            <span class="craft__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
            <h3 class="display display--md">${step.title}</h3>
            <p>${step.text}</p>
          </div>
        </li>`
    )
    .join('');

  const main = `
<main id="main">

  <!-- Hero -->
  <section class="hero" data-hero aria-labelledby="hero-title">
    <div class="hero__media">${heroImg}</div>
    <div class="hero__scrim" aria-hidden="true"></div>
    <div class="container hero__content">
      <p class="eyebrow hero__eyebrow" data-hero-item>Copenhagen · Established 2018</p>
      <h1 class="hero__title" id="hero-title">
        <span class="hero__line"><span data-hero-line>A quieter kind</span></span>
        <span class="hero__line"><span data-hero-line>of <em>luxury.</em></span></span>
      </h1>
      <p class="hero__lede" data-hero-item>Furniture shaped by nature, refined through craftsmanship, and made to belong for generations.</p>
      <div class="hero__actions" data-hero-item>
        <a class="btn btn--light" href="collections.html"><span data-i18n="home.ctaExplore">Explore the Collection</span>${icons.arrow}</a>
        <a class="btn btn--ghost-light" href="our-story.html"><span data-i18n="home.ctaStory">Discover Our Story</span></a>
      </div>
    </div>
    <div class="container hero__foot">
      <a class="hero__scroll" href="#philosophy" data-hero-item>
        <span class="hero__scroll-line" aria-hidden="true"></span>
        <span data-i18n="home.scroll">Scroll to explore</span>
      </a>
      <a class="hero__featured" href="products/soren-coffee-table.html" data-hero-item>
        <span class="hero__featured-label">Featured piece</span>
        <span class="hero__featured-name">The Soren Coffee Table</span>
        ${icons.arrow}
      </a>
    </div>
  </section>

  <!-- Philosophy -->
  <section class="section philosophy" id="philosophy" aria-labelledby="philosophy-title">
    <div class="container philosophy__grid">
      <div class="philosophy__lead reveal">
        <p class="eyebrow">The AURELLE Philosophy</p>
        <h2 class="display display--xl" id="philosophy-title">Fewer things.<br><em>Better chosen.</em><br>Made to belong.</h2>
      </div>
      <div class="philosophy__body reveal" data-reveal-delay="1">
        <p class="lede">We believe a home is not furnished all at once. It is gathered — slowly, deliberately — until every object in it has earned its place.</p>
        <p>For eight years, AURELLE has worked with independent artisans across Europe to make furniture and objects that resist the passing season. Solid oak, honed travertine, hand-blown glass, Belgian linen: materials chosen for how they feel on the first day, and for how they will look after twenty years of use.</p>
        <p>Nothing is designed to shout. Each piece is reduced to its necessary lines, then finished with care in our Copenhagen atelier, so it can settle quietly into your life and stay there.</p>
        ${textLink('our-story.html', '<span data-i18n="home.storyLink">Read our story</span>')}
      </div>
    </div>
  </section>

  <!-- Furniture -->
  <section class="section section--cream" aria-labelledby="living-title">
    <div class="container">
      <header class="section-head reveal">
        <div class="section-head__title">
          <p class="eyebrow">01 — Furniture</p>
          <h2 class="display display--lg" id="living-title">The Living Collection</h2>
        </div>
        <div class="section-head__aside">
          <p>Four foundational pieces, made to order in solid timber, natural stone and hand-blown glass.</p>
          ${textLink('furniture.html', '<span data-i18n="home.furniture">Explore Furniture</span>')}
        </div>
      </header>
      <div class="grid grid--4 grid--stagger" data-stagger>
        ${furniture.map((p, i) => productCard(prefix, p, { index: i + 1, sizes: SIZES.card4 })).join('')}
      </div>
    </div>
  </section>

  <!-- Objects -->
  <section class="section section--sand" aria-labelledby="objects-title">
    <div class="container objects-home">
      <div class="objects-home__intro reveal">
        <p class="eyebrow">02 — Objects</p>
        <h2 class="display display--lg" id="objects-title">Small rituals, <em>quietly</em> considered.</h2>
        <p class="lede">The finishing notes of a home — turned, thrown and woven by hand for the everyday gestures that make a space feel like yours.</p>
        ${textLink('objects.html', '<span data-i18n="home.objects">Explore Objects</span>')}
      </div>
      <div class="grid grid--2 objects-home__grid" data-stagger>
        ${objects.map((p, i) => productCard(prefix, p, { index: i + 5, ratio: '1 / 1', sizes: SIZES.card2 })).join('')}
      </div>
    </div>
  </section>

  <!-- Craftsmanship (sticky) -->
  <section class="section section--ink craft" id="craft" data-craft aria-labelledby="craft-title">
    <div class="container craft__grid">
      <div class="craft__intro">
        <div class="craft__sticky reveal">
          <p class="eyebrow">03 — Craftsmanship</p>
          <h2 class="display display--lg" id="craft-title">Made slowly.<br><em>Made to belong.</em></h2>
          <p class="lede">Every AURELLE piece passes through a small number of hands. We work at the pace the material asks for — and stop when it is right.</p>
          <div class="craft__meter" aria-hidden="true"><span class="craft__meter-fill" data-craft-bar></span></div>
          <p class="craft__count" aria-hidden="true"><span data-craft-current>01</span><span class="craft__count-sep">/</span>04</p>
          <a class="btn btn--outline-light" href="our-story.html"><span>Discover our craft</span>${icons.arrow}</a>
        </div>
      </div>
      <ol class="craft__steps" data-stagger>
        ${craft}
      </ol>
    </div>
  </section>

  <!-- Spaces -->
  <section class="section" aria-labelledby="spaces-title">
    <div class="container">
      <header class="section-head reveal">
        <div class="section-head__title">
          <p class="eyebrow">04 — Spaces</p>
          <h2 class="display display--lg" id="spaces-title">Spaces shaped by <em>stillness.</em></h2>
        </div>
        <div class="section-head__aside">
          <p>From private homes to boutique hospitality, we shape complete interiors around light, material and the people who will live in them.</p>
          ${textLink('spaces.html', '<span data-i18n="home.spaces">View all spaces</span>')}
        </div>
      </header>

      <div class="spaces-preview">
        <article class="project-feature reveal">
          <a class="project-feature__media" href="spaces/coastal-residence.html" aria-label="View The Coastal Residence">
            ${f(prefix, 'coast', { alt: projects[0].images[0].alt, ratio: '16 / 10', sizes: '(max-width: 1000px) 100vw, 62vw', className: 'zoom-frame' })}
          </a>
          <div class="project-feature__body">
            <p class="eyebrow">${esc(projects[0].category)} · ${esc(projects[0].location)} · ${esc(projects[0].year)}</p>
            <h3 class="display display--md"><a href="spaces/coastal-residence.html">${esc(projects[0].title)}</a></h3>
            <p>${esc(projects[0].summary)}</p>
            ${textLink('spaces/coastal-residence.html', 'View project')}
          </div>
        </article>

        <div class="spaces-preview__side" data-stagger>
          ${projects
            .slice(1)
            .map(
              (p) => `
          <article class="project-mini stagger-item">
            <a class="project-mini__media" href="spaces/${p.slug}.html" aria-label="View ${esc(p.title)}">
              ${f(prefix, p.images[0].base, { alt: p.images[0].alt, ratio: '4 / 3', sizes: '(max-width: 1000px) 100vw, 30vw', className: 'zoom-frame' })}
            </a>
            <div class="project-mini__body">
              <p class="eyebrow">${esc(p.category)} · ${esc(p.location)} · ${esc(p.year)}</p>
              <h3 class="display display--sm"><a href="spaces/${p.slug}.html">${esc(p.title)}</a></h3>
              <p>${esc(p.summary)}</p>
            </div>
          </article>`
            )
            .join('')}
        </div>
      </div>
    </div>
  </section>

  <!-- Founder quote -->
  <section class="section section--cream founder-quote" aria-labelledby="founder-title">
    <div class="container container--narrow reveal">
      <p class="eyebrow" id="founder-title">From the Founder</p>
      <blockquote class="founder-quote__block">
        <p class="display display--xl">“Good design doesn’t demand attention. It earns a place in your life, <em>quietly</em>, over time.”</p>
      </blockquote>
      <footer class="founder-quote__foot">
        <span class="founder-quote__mark" aria-hidden="true">EV</span>
        <div>
          <strong>${esc(founder.name)}</strong>
          <span>${esc(founder.role)}</span>
        </div>
      </footer>
    </div>
  </section>

  <!-- Services -->
  <section class="section" aria-labelledby="services-title">
    <div class="container">
      <header class="section-head reveal">
        <div class="section-head__title">
          <p class="eyebrow">05 — Services</p>
          <h2 class="display display--lg" id="services-title">From a single piece to an <em>entire home.</em></h2>
        </div>
        <div class="section-head__aside">
          <p>Our studio offers a complete interior design service grounded in the same patient approach as our furniture.</p>
          ${textLink('contact.html#services', 'Explore our services')}
        </div>
      </header>
      <ol class="service-rows" data-stagger>
        ${services
          .map(
            (s, i) => `
        <li class="service-row stagger-item">
          <span class="service-row__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
          <div class="service-row__main">
            <h3 class="display display--md"><a href="contact.html?topic=${['interior', 'architecture', 'hospitality'][i]}#enquiry">${esc(s.title)}</a></h3>
            <p>${esc(s.description)}</p>
          </div>
          <div class="service-row__meta">
            <span class="service-row__price">${esc(s.price)}</span>
            <span class="service-row__detail">${esc(s.detail)}</span>
            ${textLink(`contact.html?topic=${['interior', 'architecture', 'hospitality'][i]}#enquiry`, 'Enquire')}
          </div>
        </li>`
          )
          .join('')}
      </ol>
    </div>
  </section>

  <!-- Journal -->
  <section class="section section--cream" aria-labelledby="journal-title">
    <div class="container">
      <header class="section-head reveal">
        <div class="section-head__title">
          <p class="eyebrow">06 — Journal</p>
          <h2 class="display display--lg" id="journal-title">Notes on living <em>well.</em></h2>
        </div>
        <div class="section-head__aside">
          <p>Essays on materials, craft and the quiet art of making a home.</p>
          ${textLink('journal.html', '<span data-i18n="home.journal">Read the Journal</span>')}
        </div>
      </header>
      <div class="grid grid--3" data-stagger>
        ${journal.slice(0, 3).map((a) => articleCard(prefix, a, { sizes: SIZES.card3 })).join('')}
      </div>
    </div>
  </section>

  <!-- Testimonials -->
  <section class="section section--sand" aria-labelledby="testimonials-title">
    <div class="container">
      <header class="section-head section-head--center reveal">
        <div class="section-head__title">
          <p class="eyebrow">07 — Kind Words</p>
          <h2 class="display display--lg" id="testimonials-title">From the homes we’ve helped shape.</h2>
        </div>
      </header>
      <div class="grid grid--3 testimonials" data-stagger>
        ${testimonials
          .map(
            (t) => `
        <figure class="testimonial stagger-item">
          <span class="testimonial__mark" aria-hidden="true">“</span>
          <blockquote><p>${esc(t.quote)}</p></blockquote>
          <figcaption><span class="testimonial__name">${esc(t.name)}</span><span class="testimonial__role">${esc(t.role)}</span></figcaption>
        </figure>`
          )
          .join('')}
      </div>
    </div>
  </section>

  ${closingCta({
    eyebrow: 'Visit the Studio',
    title: 'Come and sit <em>with us.</em>',
    text: 'Our Copenhagen showroom is open Monday to Saturday. Begin with a piece, a room, or simply a question — we would love to meet you.',
    primary: { href: 'contact.html#enquiry', label: 'Begin a conversation' },
    secondary: { href: 'collections.html', label: 'Explore Collections' },
  })}
</main>`;

  return {
    title: 'AURELLE — Contemporary Scandinavian Luxury Furniture & Interiors',
    description:
      'AURELLE crafts contemporary Scandinavian luxury furniture, objects and interiors in Copenhagen. Explore the Living and Objects collections, our spaces and our story.',
    depth: 0,
    current: 'home',
    overlay: true,
    main,
  };
}

/* ================================================================== */
/* Shared closing CTA band                                             */
/* ================================================================== */

function closingCta({ eyebrow, title, text, primary, secondary, image }) {
  return `
  <section class="cta-band${image ? ' cta-band--image' : ''}" aria-labelledby="cta-title">
    ${image ? f('', image.base, { alt: image.alt, ratio: '16 / 7', sizes: SIZES.full, className: 'cta-band__bg' }) : ''}
    <div class="container cta-band__inner reveal">
      <p class="eyebrow">${eyebrow}</p>
      <h2 class="display display--xl" id="cta-title">${title}</h2>
      <p class="cta-band__text">${text}</p>
      <div class="cta-band__actions">
        <a class="btn ${image ? 'btn--light' : 'btn--light'}" href="${primary.href}"><span>${primary.label}</span>${icons.arrow}</a>
        ${secondary ? `<a class="btn btn--ghost-light" href="${secondary.href}"><span>${secondary.label}</span></a>` : ''}
      </div>
    </div>
  </section>`;
}

/* ================================================================== */
/* COLLECTIONS                                                         */
/* ================================================================== */

function collectionsPage() {
  const prefix = '';
  const rows = collections
    .map((c, i) => {
      let piecesHtml = '';
      if (c.pieces.length) {
        piecesHtml = `<ul class="collection-row__pieces">${c.pieces
          .map((slug) => {
            const p = products.find((x) => x.slug === slug);
            return `<li><a href="products/${p.slug}.html"><span>${esc(p.name)}</span><span class="price" data-price="${p.price}">€${p.price.toLocaleString('en-US')}</span></a></li>`;
          })
          .join('')}</ul>`;
      } else {
        piecesHtml = `<ul class="collection-row__pieces collection-row__pieces--plain"><li><span>Bespoke furniture &amp; fitted joinery</span></li><li><span>Material &amp; finish consultation</span></li><li><span>Made with our artisan partners in Denmark and abroad</span></li></ul>`;
      }
      return `
      <article class="collection-row${i % 2 === 1 ? ' collection-row--flip' : ''} reveal" aria-labelledby="col-${c.slug}">
        <a class="collection-row__media" href="${c.href}">
          ${f(prefix, c.image, { alt: c.imageAlt, ratio: '4 / 5', sizes: '(max-width: 900px) 100vw, 44vw', eager: i === 0, className: 'zoom-frame' })}
          <span class="collection-row__index" aria-hidden="true">${c.index}</span>
        </a>
        <div class="collection-row__body">
          <p class="eyebrow">Collection ${c.index}</p>
          <h2 class="display display--xl" id="col-${c.slug}">${esc(c.name)}</h2>
          <p class="collection-row__tagline">${esc(c.tagline)}</p>
          <p class="lede">${esc(c.description)}</p>
          ${piecesHtml}
          <a class="btn btn--primary" href="${c.href}"><span>${esc(c.cta)}</span>${icons.arrow}</a>
        </div>
      </article>`;
    })
    .join('');

  const main = `
<main id="main">
  ${pageHead(prefix, {
    crumb: [{ label: 'Home', href: 'index.html' }, { label: 'Collections' }],
    eyebrow: 'Collections',
    title: 'Three collections,<br><em>one quiet philosophy.</em>',
    lede: 'Furniture for the rooms where life gathers, objects for its everyday rituals, and bespoke pieces made for one space alone. Each begins with the same question: what will still feel right in twenty years?',
  })}
  <section class="section section--tight section--cream" aria-label="AURELLE collections">
    <div class="container collection-rows">
      ${rows}
    </div>
  </section>
  ${closingCta({
    eyebrow: 'Begin somewhere',
    title: 'A collection is only <em>a beginning.</em>',
    text: 'Visit the showroom to see the materials in person, or write to us and we will help you choose the first piece.',
    primary: { href: 'contact.html#enquiry', label: 'Book a consultation' },
    secondary: { href: 'furniture.html', label: 'Browse Furniture' },
  })}
</main>`;

  return {
    title: 'Collections',
    description:
      'Explore the AURELLE collections: The Living Collection of furniture, The Objects Collection of hand-made pieces, and The Atelier Collection of bespoke commissions.',
    depth: 0,
    current: 'collections',
    overlay: false,
    main,
  };
}

/* ================================================================== */
/* FURNITURE / OBJECTS                                                 */
/* ================================================================== */

function cataloguePage(type) {
  const prefix = '';
  const isFurniture = type === 'furniture';
  const items = isFurniture ? furniture : objects;
  const categories = ['All', ...new Set(items.map((p) => p.category))];
  const copy = isFurniture
    ? {
        crumb: [{ label: 'Home', href: 'index.html' }, { label: 'Furniture' }],
        eyebrow: 'The Living Collection',
        title: 'Furniture made to be<br><em>lived with.</em>',
        lede: 'A lounge chair, a coffee table, a sideboard and a pendant — four foundational pieces, each made to order in our Copenhagen atelier and built to gather a lifetime of quiet moments.',
        filterKey: 'nav.furniture',
        chips: ['All', 'Seating', 'Tables', 'Storage', 'Lighting'],
        detail: 'Made to order · 8–12 weeks · White-glove delivery',
      }
    : {
        crumb: [{ label: 'Home', href: 'index.html' }, { label: 'Objects' }],
        eyebrow: 'The Objects Collection',
        title: 'Small objects,<br><em>quietly considered.</em>',
        lede: 'A vase, a candle holder, a throw and a bowl: the finishing notes of a home. Each is shaped or woven by hand in small runs, chosen for the way it feels in daily use.',
        filterKey: 'nav.objects',
        chips: ['All', 'Ceramics', 'Stone', 'Textiles', 'Wood'],
        detail: 'Hand-finished · 6–10 weeks · Gift-wrapped with care',
      };

  const main = `
<main id="main">
  ${pageHead(prefix, {
    crumb: copy.crumb,
    eyebrow: copy.eyebrow,
    title: copy.title,
    lede: copy.lede,
    extra: `<p class="page-head__count"><strong>${String(items.length).padStart(2, '0')}</strong> pieces · ${copy.detail}</p>`,
  })}

  <section class="section section--tight" aria-label="${isFurniture ? 'Furniture catalogue' : 'Objects catalogue'}" data-filter-group>
    <div class="container">
      <div class="filter-bar reveal">
        <div class="chips" role="group" aria-label="Filter by category">
          ${categories
            .map(
              (cat, i) =>
                `<button class="chip${i === 0 ? ' is-active' : ''}" type="button" data-filter-btn="${esc(cat)}" aria-pressed="${i === 0}">${esc(cat)}</button>`
            )
            .join('')}
        </div>
        <p class="filter-bar__count" aria-live="polite"><span data-filter-count>${items.length}</span> <span data-filter-word>pieces</span></p>
      </div>

      <div class="grid grid--4 catalogue-grid" data-filter-grid data-stagger>
        ${items.map((p, i) => productCard(prefix, p, { index: i + 1, sizes: SIZES.card4, heading: 'h2', eager: i === 0 })).join('')}
      </div>
      <p class="filter-empty" data-filter-empty hidden>No pieces in this category yet. <button class="text-btn" type="button" data-filter-reset>Show all pieces</button></p>
    </div>
  </section>

  <section class="section section--cream">
    <div class="container split-cta">
      <div class="split-cta__media reveal">
        ${f(prefix, 'craft-swatches', { alt: 'An interior designer matching natural finish samples to an architectural plan.', ratio: '5 / 4', sizes: '(max-width: 900px) 100vw, 48vw' })}
      </div>
      <div class="split-cta__body reveal" data-reveal-delay="1">
        <p class="eyebrow">The Atelier Collection</p>
        <h2 class="display display--xl">Something made only <em>for your room.</em></h2>
        <p class="lede">Every piece in our collections can be adapted in size, timber or textile. For something entirely of its own — a fitted sideboard, a longer table, a chair in your own cloth — our atelier takes on a small number of bespoke commissions each season.</p>
        <ul class="tick-list">
          <li>Dimensions and proportions drawn for your space</li>
          <li>Material and finish guidance from our studio</li>
          <li>Made by the same artisans, to the same standard</li>
        </ul>
        <div class="split-cta__actions">
          <a class="btn btn--primary" href="contact.html?topic=bespoke#enquiry"><span>Commission a piece</span>${icons.arrow}</a>
          ${textLink('contact.html#enquiry', 'Ask a question')}
        </div>
      </div>
    </div>
  </section>
</main>`;

  return {
    title: isFurniture ? 'Furniture — The Living Collection' : 'Objects — The Objects Collection',
    description: isFurniture
      ? 'Explore AURELLE furniture: hand-finished lounge chairs, travertine coffee tables, walnut sideboards and glass pendants made to order in Copenhagen.'
      : 'Explore AURELLE objects: hand-thrown ceramic vases, alabaster candle holders, Belgian linen throws and turned walnut bowls.',
    depth: 0,
    current: isFurniture ? 'furniture' : 'objects',
    overlay: false,
    main,
  };
}

/* ================================================================== */
/* SPACES (listing)                                                    */
/* ================================================================== */

function spacesPage() {
  const prefix = '';
  const rows = projects
    .map(
      (p, i) => `
      <article class="project-row reveal" aria-labelledby="project-${p.slug}">
        <a class="project-row__media zoom-host" href="spaces/${p.slug}.html" aria-label="View ${esc(p.title)}">
          ${f(prefix, p.images[0].base, { alt: p.images[0].alt, ratio: '16 / 9', sizes: SIZES.wide, className: 'zoom-frame' })}
        </a>
        <div class="project-row__body">
          <div class="project-row__lead">
            <span class="project-row__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
            <p class="eyebrow">${esc(p.category)} · ${esc(p.location)} · ${esc(p.year)}</p>
            <h2 class="display display--xl" id="project-${p.slug}"><a href="spaces/${p.slug}.html">${esc(p.title)}</a></h2>
          </div>
          <div class="project-row__aside">
            <p class="lede">${esc(p.summary)}</p>
            ${textLink(`spaces/${p.slug}.html`, 'View project')}
          </div>
        </div>
      </article>`
    )
    .join('');

  const main = `
<main id="main">
  <section class="page-hero page-hero--spaces" data-hero aria-labelledby="page-title">
    ${mediaHero(prefix, 'light-sheer', { alt: 'Sheer linen curtains moving in gentle sunlight in a calm interior.', position: 'center 45%' })}
    <div class="page-hero__scrim" aria-hidden="true"></div>
    <div class="container page-hero__content">
      ${crumbs(prefix, [{ label: 'Home', href: 'index.html' }, { label: 'Spaces' }], { light: true })}
      <p class="eyebrow" data-hero-item>Spaces</p>
      <h1 class="display display--2xl" id="page-title"><span class="hero__line"><span data-hero-line>Spaces shaped by</span></span><span class="hero__line"><span data-hero-line><em>stillness.</em></span></span></h1>
      <p class="page-hero__lede" data-hero-item>Complete interiors for private homes and considered hospitality — designed around light, natural material and the unhurried rhythm of the people who use them.</p>
    </div>
  </section>

  <section class="section" aria-label="Selected spaces">
    <div class="container">
      <header class="section-head reveal">
        <div class="section-head__title">
          <p class="eyebrow">Selected Work</p>
          <h2 class="display display--lg">Three homes, three <em>kinds of quiet.</em></h2>
        </div>
        <div class="section-head__aside">
          <p>Each project begins with the room as it is — its light, its proportions, its history — and is shaped from there.</p>
          ${textLink('contact.html#enquiry', '<span data-i18n="spaces.cta">Start a project</span>')}
        </div>
      </header>
      <div class="project-rows">
        ${rows}
      </div>
    </div>
  </section>

  <section class="section section--cream" aria-labelledby="approach-title">
    <div class="container">
      <header class="section-head section-head--center reveal">
        <div class="section-head__title">
          <p class="eyebrow">How We Work</p>
          <h2 class="display display--lg" id="approach-title">A considered process, from first visit to <em>final placement.</em></h2>
        </div>
      </header>
      <ol class="process-grid" data-stagger>
        ${[
          ['Listen & visit', 'We begin in your space, at different hours of the day, watching how the light moves and how you already live.'],
          ['Draw & sample', 'Plans, material boards and finish samples are developed together until the room feels inevitable.'],
          ['Make & source', 'Bespoke pieces are made in our atelier; furniture, lighting and art are curated from our collections and trusted makers.'],
          ['Place & finish', 'We install every piece, position the lighting and leave the room ready to be lived in.'],
        ]
          .map(
            ([title, text], i) => `
        <li class="process-step stagger-item">
          <span class="process-step__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
          <h3 class="display display--sm">${title}</h3>
          <p>${text}</p>
        </li>`
          )
          .join('')}
      </ol>
    </div>
  </section>

  ${closingCta({
    eyebrow: 'Your Space',
    title: 'Have a room in <em>mind?</em>',
    text: 'Tell us a little about the space, the light and how you would like to live in it. We will arrange a first conversation.',
    primary: { href: 'contact.html#enquiry', label: 'Start a project' },
    secondary: { href: 'our-story.html', label: 'Meet the Studio' },
  })}
</main>`;

  return {
    title: 'Spaces',
    description:
      'AURELLE Spaces: private residences and hospitality interiors in Portugal, Copenhagen and New York, shaped by natural materials, light and quiet.',
    depth: 0,
    current: 'spaces',
    overlay: true,
    main,
  };
}

/* ================================================================== */
/* OUR STORY                                                           */
/* ================================================================== */

function storyPage() {
  const prefix = '';
  const values = [
    ['Honest materials', 'Oak, walnut, travertine, alabaster, glass and linen — chosen for how they age, not only for how they look when new. We finish them lightly so they can breathe, soften and be repaired by hand.'],
    ['Enduring design', 'Our pieces are reduced to their necessary lines. No trend decides a proportion; no season dates a silhouette. The aim is simply that a room should still feel right ten years from now.'],
    ['Human craftsmanship', 'We work with a small circle of independent artisans who share our patience. Their hands are present in every joint, glaze and weave — and in the small variations that make each piece one of one.'],
  ];

  const main = `
<main id="main">
  <section class="page-hero page-hero--story" data-hero aria-labelledby="page-title">
    ${mediaHero(prefix, 'craft-studio', { alt: 'An architect developing an interior concept with natural finish samples on a wooden table.', position: 'center 55%' })}
    <div class="page-hero__scrim" aria-hidden="true"></div>
    <div class="container page-hero__content">
      ${crumbs(prefix, [{ label: 'Home', href: 'index.html' }, { label: 'Our Story' }], { light: true })}
      <p class="eyebrow" data-hero-item>Our Story</p>
      <h1 class="display display--2xl" id="page-title"><span class="hero__line"><span data-hero-line>A quieter kind of luxury,</span></span><span class="hero__line"><span data-hero-line><em>made to last.</em></span></span></h1>
      <p class="page-hero__lede" data-hero-item>Founded in Copenhagen in 2018 by Elias Vestergaard, AURELLE began with seven pieces and one belief: that the objects we live with should grow more meaningful with time.</p>
    </div>
  </section>

  <section class="section" aria-labelledby="story-origins">
    <div class="container story-grid">
      <div class="story-grid__lead reveal">
        <p class="eyebrow">Our Beginning</p>
        <h2 class="display display--xl" id="story-origins">Rooted in a coastal town. Shaped by a slower way of <em>living.</em></h2>
      </div>
      <div class="story-grid__body reveal" data-reveal-delay="1">
        ${founder.story.map((p) => `<p class="lede">${esc(p)}</p>`).join('')}
        <div class="signature">
          <span class="signature__mark" aria-hidden="true">EV</span>
          <div><strong>${esc(founder.name)}</strong><span>${esc(founder.role)}</span></div>
        </div>
      </div>
    </div>
  </section>

  <section class="section section--tight section--ink stats-band" aria-label="AURELLE in numbers">
    <div class="container">
      <ol class="stats-grid" data-stagger>
        ${stats
          .map(
            (s) => `
        <li class="stat stagger-item">
          <span class="stat__value display">${esc(s.value)}</span>
          <span class="stat__label">${esc(s.label)}</span>
        </li>`
          )
          .join('')}
      </ol>
    </div>
  </section>

  <section class="section" aria-labelledby="values-title">
    <div class="container">
      <header class="section-head reveal">
        <div class="section-head__title">
          <p class="eyebrow">What We Believe</p>
          <h2 class="display display--lg" id="values-title">Three principles, quietly <em>kept.</em></h2>
        </div>
        <div class="section-head__aside">
          <p>They are not a manifesto. They are simply the standards we hold every piece to before it leaves the workshop.</p>
        </div>
      </header>
      <div class="values-grid" data-stagger>
        ${values
          .map(
            ([title, text], i) => `
        <article class="value-card stagger-item">
          <span class="value-card__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
          <h3 class="display display--md">${title}</h3>
          <p>${text}</p>
        </article>`
          )
          .join('')}
      </div>
    </div>
  </section>

  <section class="section section--tight" aria-labelledby="making-title">
    <div class="container">
      <header class="section-head reveal">
        <div class="section-head__title">
          <p class="eyebrow">Inside the Atelier</p>
          <h2 class="display display--lg" id="making-title">The making of a piece.</h2>
        </div>
        <div class="section-head__aside">
          <p>From selecting a board to the final inspection in daylight — a glimpse of the slow work behind every AURELLE object.</p>
        </div>
      </header>
      <div class="making-grid">
        <figure class="making-grid__item making-grid__item--tall reveal">
          ${f(prefix, 'craft-measure', { alt: 'A wooden workbench with rulers and measuring tapes for carpentry.', ratio: '3 / 4', sizes: '(max-width: 900px) 100vw, 32vw' })}
          <figcaption><span>01</span> Selected, rested and measured by hand</figcaption>
        </figure>
        <figure class="making-grid__item reveal" data-reveal-delay="1">
          ${f(prefix, 'craft-walnut', { alt: 'Pale book pages resting against warm walnut grain.', ratio: '3 / 4', sizes: '(max-width: 900px) 100vw, 32vw' })}
          <figcaption><span>02</span> Grain left to remain itself</figcaption>
        </figure>
        <figure class="making-grid__item making-grid__item--offset reveal" data-reveal-delay="2">
          ${f(prefix, 'craft-studio', { alt: 'An architect developing an interior concept with finish samples.', ratio: '3 / 4', sizes: '(max-width: 900px) 100vw, 32vw' })}
          <figcaption><span>03</span> Every detail considered in daylight</figcaption>
        </figure>
      </div>
      <div class="making-actions reveal">
        ${textLink('journal/from-raw-timber-to-finished-form.html', 'Read: From Raw Timber to Finished Form')}
        ${textLink('contact.html#studio', 'Visit the studio')}
      </div>
    </div>
  </section>

  <section class="section section--cream founder-quote" aria-labelledby="founder-title">
    <div class="container container--narrow reveal">
      <p class="eyebrow" id="founder-title">In the Founder’s Words</p>
      <blockquote class="founder-quote__block">
        <p class="display display--xl">“${esc(founder.quote)}”</p>
      </blockquote>
      <footer class="founder-quote__foot">
        <span class="founder-quote__mark" aria-hidden="true">EV</span>
        <div><strong>${esc(founder.name)}</strong><span>${esc(founder.role)}</span></div>
      </footer>
    </div>
  </section>

  ${closingCta({
    eyebrow: 'Be Part of It',
    title: 'Live with fewer, <em>better</em> things.',
    text: 'Explore the collections shaped by our first eight years, or come and meet us in Copenhagen.',
    primary: { href: 'collections.html', label: 'Explore Collections' },
    secondary: { href: 'contact.html#enquiry', label: 'Begin a conversation' },
  })}
</main>`;

  return {
    title: 'Our Story',
    description:
      'The AURELLE story: founded in Copenhagen in 2018 by Elias Vestergaard, working with independent artisans to make furniture and interiors that age beautifully.',
    depth: 0,
    current: 'story',
    overlay: true,
    main,
  };
}

/* ================================================================== */
/* JOURNAL (listing)                                                   */
/* ================================================================== */

function journalPage() {
  const prefix = '';
  const categories = ['All', ...new Set(journal.map((a) => a.category))];
  const featured = journal[0];

  const main = `
<main id="main">
  ${pageHead(prefix, {
    crumb: [{ label: 'Home', href: 'index.html' }, { label: 'Journal' }],
    eyebrow: 'The Journal',
    title: 'Notes on living <em>well.</em>',
    lede: 'Essays on materials, craft, light and the quiet art of making a home — written by our studio in Copenhagen.',
  })}

  <section class="section section--tight section--cream" data-article-filter aria-label="Journal articles">
    <div class="container">
      <div class="journal-featured reveal" data-journal-featured>
        <p class="eyebrow journal-featured__label">Latest Essay</p>
        ${articleCard(prefix, featured, { featured: true, stagger: false, heading: 'h2', sizes: SIZES.wide, eager: true })}
      </div>

      <div class="filter-bar journal-filter reveal">
        <div class="chips" role="group" aria-label="Filter journal by category">
          ${categories
            .map(
              (cat, i) =>
                `<button class="chip${i === 0 ? ' is-active' : ''}" type="button" data-article-filter-btn="${esc(cat)}" aria-pressed="${i === 0}">${esc(cat)}</button>`
            )
            .join('')}
        </div>
        <p class="filter-bar__count" aria-live="polite"><span data-article-count>${journal.length}</span> essays</p>
      </div>

      <div class="grid grid--3 journal-grid" data-article-grid data-stagger>
        ${journal
          .map((a, i) =>
            articleCard(prefix, a, { sizes: SIZES.card3, stagger: true }).replace(
              'class="article-card',
              `class="article-card${i === 0 ? ' article-card--dup' : ''}`
            ).replace('<article ', `<article data-index="${i}"${i === 0 ? ' hidden' : ''} `)
          )
          .join('')}
      </div>
      <p class="filter-empty" data-article-empty hidden>No essays in this category yet. <button class="text-btn" type="button" data-article-reset>Show all essays</button></p>
    </div>
  </section>

  <section class="section" aria-labelledby="journal-topics-title">
    <div class="container split-cta split-cta--reverse">
      <div class="split-cta__media reveal">
        ${f(prefix, 'editorial-sideboard', { alt: 'A wabi-sabi sideboard styled with a dark vase, candles and dried branches.', ratio: '5 / 4', sizes: '(max-width: 900px) 100vw, 48vw' })}
      </div>
      <div class="split-cta__body reveal" data-reveal-delay="1">
        <p class="eyebrow">Letters from Copenhagen</p>
        <h2 class="display display--xl">Slow reading, once a <em>month.</em></h2>
        <p class="lede">New essays, early previews of collections and occasional notes from the workshop — delivered quietly to your inbox.</p>
        <a class="btn btn--primary" href="#newsletter-email" data-focus-newsletter><span>Subscribe to the newsletter</span>${icons.arrow}</a>
      </div>
    </div>
  </section>
</main>`;

  return {
    title: 'Journal',
    description:
      'The AURELLE Journal: essays on natural materials, craftsmanship, Danish living, light and interior design from our studio in Copenhagen.',
    depth: 0,
    current: 'journal',
    overlay: false,
    main,
  };
}

/* ================================================================== */
/* CONTACT                                                             */
/* ================================================================== */

function contactPage() {
  const prefix = '';
  const topics = [
    ['General enquiry', 'form.topicGeneral'],
    ['Private interior design', 'form.topicInterior'],
    ['Architectural collaboration', 'form.topicArchitecture'],
    ['Hospitality spaces', 'form.topicHospitality'],
    ['Bespoke furniture', 'form.topicBespoke'],
  ];

  const faq = accordion(
    'faq',
    servicesFAQ.map((item, i) => ({
      title: item.q,
      html: `<p>${esc(item.a)}</p>`,
      open: i === 0,
    })),
    { single: true }
  );

  const main = `
<main id="main">
  ${pageHead(prefix, {
    crumb: [{ label: 'Home', href: 'index.html' }, { label: 'Contact' }],
    eyebrow: 'Contact',
    title: 'Let’s make something <em>lasting.</em>',
    lede: 'Whether you have a room in mind, a piece to commission or simply a question about materials, we would be glad to hear from you. We reply within two working days.',
  })}

  <section class="section section--tight" id="enquiry" aria-labelledby="enquiry-title">
    <div class="container contact-grid">
      <div class="contact-form-wrap reveal">
        <h2 class="display display--md" id="enquiry-title">Begin a conversation</h2>
        <form class="form" data-form="contact" novalidate>
          <div class="field">
            <label class="field__label" for="contact-name"><span data-i18n="form.name">Name</span> <span class="field__req" aria-hidden="true">*</span></label>
            <input class="field__control" id="contact-name" name="name" type="text" autocomplete="name" required aria-describedby="contact-name-error">
            <p class="field__error" id="contact-name-error" data-error-for="name" hidden></p>
          </div>
          <div class="field">
            <label class="field__label" for="contact-email"><span data-i18n="form.email">Email</span> <span class="field__req" aria-hidden="true">*</span></label>
            <input class="field__control" id="contact-email" name="email" type="email" inputmode="email" autocomplete="email" required aria-describedby="contact-email-error">
            <p class="field__error" id="contact-email-error" data-error-for="email" hidden></p>
          </div>
          <div class="field">
            <label class="field__label" for="contact-topic"><span data-i18n="form.topic">Enquiry type</span> <span class="field__req" aria-hidden="true">*</span></label>
            <div class="field__select">
              <select class="field__control" id="contact-topic" name="topic" required aria-describedby="contact-topic-error">
                <option value="" selected disabled data-i18n="form.topicPlaceholder">Select an enquiry type</option>
                ${topics.map(([val, key]) => `<option value="${esc(val)}" data-i18n="${key}">${esc(val)}</option>`).join('')}
              </select>
            </div>
            <p class="field__error" id="contact-topic-error" data-error-for="topic" hidden></p>
          </div>
          <div class="field">
            <label class="field__label" for="contact-message"><span data-i18n="form.message">Message</span> <span class="field__req" aria-hidden="true">*</span></label>
            <textarea class="field__control field__control--area" id="contact-message" name="message" rows="6" required aria-describedby="contact-message-error"></textarea>
            <p class="field__error" id="contact-message-error" data-error-for="message" hidden></p>
          </div>
          <button class="btn btn--primary btn--full" type="submit"><span data-i18n="form.submit">Send enquiry</span>${icons.arrow}</button>
          <p class="form-status" data-form-status role="status" aria-live="polite"></p>
          <p class="form-note" data-i18n="form.note">Concept site: this form is validated in your browser and is not transmitted.</p>
        </form>
      </div>

      <aside class="contact-aside reveal" data-reveal-delay="1" aria-label="Studio details">
        <div class="contact-block" id="studio">
          <h2 class="eyebrow">The Studio</h2>
          <address class="contact-address">
            AURELLE Studio<br>
            18 Bredgade<br>
            1260 København K<br>
            Denmark
          </address>
          <dl class="contact-dl">
            <div><dt>Email</dt><dd><a href="mailto:${brand.email}">${brand.email}</a></dd></div>
            <div><dt>Press</dt><dd><a href="mailto:${brand.press}">${brand.press}</a></dd></div>
          </dl>
        </div>
        <div class="contact-block">
          <h2 class="eyebrow">Visit the Showroom</h2>
          <p>Monday–Saturday, 10:00–18:00 CET. Private appointments are available outside opening hours and are recommended for interior consultations.</p>
          <a class="text-link" href="https://www.google.com/maps/search/?api=1&amp;query=18+Bredgade%2C+Copenhagen" target="_blank" rel="noopener noreferrer"><span>Get directions</span>${icons.arrow}</a>
        </div>
        <div class="contact-block">
          <h2 class="eyebrow">Follow</h2>
          <ul class="contact-social">
            <li><a class="text-link" href="${brand.instagram}" target="_blank" rel="noopener noreferrer"><span>Instagram</span>${icons.arrow}</a></li>
            <li><a class="text-link" href="${brand.pinterest}" target="_blank" rel="noopener noreferrer"><span>Pinterest</span>${icons.arrow}</a></li>
          </ul>
        </div>
      </aside>
    </div>
  </section>

  <section class="section section--cream" id="services" aria-labelledby="contact-services-title">
    <div class="container">
      <header class="section-head reveal">
        <div class="section-head__title">
          <p class="eyebrow">Services</p>
          <h2 class="display display--lg" id="contact-services-title">Ways we can <em>work together.</em></h2>
        </div>
        <div class="section-head__aside">
          <p>Every engagement begins with a private conversation, without obligation.</p>
        </div>
      </header>
      <ol class="service-rows" data-stagger>
        ${services
          .map(
            (s, i) => `
        <li class="service-row stagger-item">
          <span class="service-row__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
          <div class="service-row__main">
            <h3 class="display display--md">${esc(s.title)}</h3>
            <p>${esc(s.description)}</p>
          </div>
          <div class="service-row__meta">
            <span class="service-row__price">${esc(s.price)}</span>
            <span class="service-row__detail">${esc(s.detail)}</span>
            <button class="text-btn text-link" type="button" data-prefill-topic="${['Private interior design', 'Architectural collaboration', 'Hospitality spaces'][i]}"><span>Enquire</span>${icons.arrow}</button>
          </div>
        </li>`
          )
          .join('')}
      </ol>
    </div>
  </section>

  <section class="section" id="client-care" aria-labelledby="care-title">
    <div class="container care-grid">
      <div class="care-intro reveal">
        <p class="eyebrow">Client Care</p>
        <h2 class="display display--xl" id="care-title">Care, delivery &amp; <em>answers.</em></h2>
        <p class="lede">A few things worth knowing about how our pieces are made, delivered and looked after. Anything else, please write to us.</p>
        <a class="btn btn--primary" href="mailto:${brand.email}"><span>Email the studio</span>${icons.arrow}</a>
      </div>
      <div class="care-accordion reveal" data-reveal-delay="1">
        ${faq}
      </div>
    </div>
  </section>
</main>`;

  return {
    title: 'Contact',
    description:
      'Contact AURELLE: visit the studio at 18 Bredgade, Copenhagen, email hello@aurelle.studio, or begin a private interior or bespoke furniture enquiry.',
    depth: 0,
    current: 'contact',
    overlay: false,
    main,
  };
}

/* ================================================================== */
/* 404                                                                 */
/* ================================================================== */

function notFoundPage() {
  const prefix = '';
  const main = `
<main id="main">
  <section class="not-found">
    <div class="container container--narrow not-found__inner">
      <p class="not-found__code display" aria-hidden="true">404</p>
      <p class="eyebrow">Page Not Found</p>
      <h1 class="display display--2xl"><span data-i18n="notFound.title">This space is quiet.</span></h1>
      <p class="lede"><span data-i18n="notFound.text">The page you were looking for does not exist, or has moved elsewhere.</span></p>
      <div class="not-found__actions">
        <a class="btn btn--primary" href="index.html"><span data-i18n="notFound.cta">Return home</span>${icons.arrow}</a>
        <a class="btn btn--outline" href="collections.html"><span>Explore Collections</span></a>
      </div>
      <nav class="not-found__links" aria-label="Helpful links">
        <a href="furniture.html">Furniture</a>
        <a href="objects.html">Objects</a>
        <a href="spaces.html">Spaces</a>
        <a href="journal.html">Journal</a>
        <a href="contact.html">Contact</a>
      </nav>
    </div>
  </section>
</main>`;

  return {
    title: 'Page Not Found',
    description: 'The page you were looking for could not be found.',
    depth: 0,
    current: '',
    overlay: false,
    main,
  };
}

/* ================================================================== */
/* CREDITS                                                             */
/* ================================================================== */

const creditRows = [
  ['hero', 'Greige Sofa and Travertine Coffee Table in a Warm Minimalist Living Room', '28890', 'greige-sofa-and-travertine-coffee-table-in-a-warm-minimalist-living-room'],
  ['editorial-sideboard', 'Wabi Sabi Interior with Large Branch Vase and Wooden Sideboard', '40895', 'wabi-sabi-interior-with-large-branch-vase-and-wooden-sideboard'],
  ['spaces-sofa', 'Minimalist Living Room with Black Sofa and Travertine Table', '36458', 'minimalist-living-room-with-black-sofa-and-travertine-table'],
  ['arlo-chair', 'Modern Curved Lounge Chair in a Sunlit Interior', '37007', 'modern-curved-lounge-chair-in-a-sunlit-interior'],
  ['console-lamp', 'Minimalist Black Console with Lounge Chair and Sheer Curtains', '37025', 'minimalist-black-console-with-lounge-chair-and-sheer-curtains'],
  ['soren-table', 'Travertine Coffee Table with Books, Green Drink and Sunglasses', '37369', 'travertine-coffee-table-with-books-green-drink-and-sunglasses'],
  ['soren-detail', 'Travertine coffee table and greige linen couch', '28876', 'travertine-coffee-table-and-greige-linen-couch'],
  ['elian-sideboard', 'Wooden Sideboard with Dried Branches and Black Candle Holders', '33210', 'wooden-sideboard-with-dried-branches-and-black-candle-holders'],
  ['noa-pendant', 'Geometric Brass, Copper and Glass Pendant Light Details', '5549', 'geometric-brass-copper-and-glass-pendant-light-details'],
  ['noa-detail', 'Overlapping White and Black Woven Orb Pendant Lights', '5544', 'overlapping-white-and-black-woven-orb-pendant-lights'],
  ['forma-vase', 'Black Ceramic Vase with White Blossoms and Coffee Table Books Beside a Gray Sofa', '42582', 'black-ceramic-vase-with-white-blossoms-and-coffee-table-books-beside-a-gray-sofa'],
  ['forma-detail', 'Neutral Ceramic Vases and Sculptures on a White Shelf', '37026', 'neutral-ceramic-vases-and-sculptures-on-a-white-shelf'],
  ['sol-candle', 'Glass Sphere and Candle Holder on a Sunlit Dark Wood Shelf', '43438', 'glass-sphere-and-candle-holder-on-a-sunlit-dark-wood-shelf'],
  ['sol-detail', 'White Candle and Ceramic Bowl with Wooden Scoop Against Marble Wall', '33135', 'white-candle-and-ceramic-bowl-with-wooden-scoop-against-marble-wall'],
  ['luma-throw', 'Woman Arranging a Textured Throw Blanket on a Beige Armchair', '33259', 'woman-arranging-a-textured-throw-blanket-on-a-beige-armchair'],
  ['luma-detail', 'Sage Green Throw Blanket Fringe Detail on Dark Velvet Armchair', '10086', 'sage-green-throw-blanket-fringe-detail-on-dark-velvet-armchair'],
  ['norr-bowl', 'Calm Reading Corner with Books, Wooden Side Table and Decorative Bowl', '40910', 'calm-reading-corner-with-books-wooden-side-table-and-decorative-bowl'],
  ['norr-detail', 'Quail Eggs And Feather In Wooden Bowl On Woven Chair', '30173', 'quail-eggs-and-feather-in-wooden-bowl-on-woven-chair'],
  ['craft-swatches', 'Interior Designer Matching Finish Samples to an Architectural Floor Plan', '27996', 'interior-designer-matching-finish-samples-to-an-architectural-floor-plan'],
  ['craft-studio', 'Architect Developing Interior Concept With Finish Samples', '27986', 'architect-developing-interior-concept-with-finish-samples'],
  ['craft-measure', 'Wooden Workbench with Rulers and Measuring Tapes for Carpentry and DIY Projects', '4705', 'wooden-workbench-with-rulers-and-measuring-tapes-for-carpentry-and-diy-projects'],
  ['craft-walnut', 'Stacked White Book Pages Against Warm Walnut Wood Grain', '27381', 'stacked-white-book-pages-against-warm-walnut-wood-grain'],
  ['craft-oak', 'Light Oak Parquet with Natural Wood Grain and Pale Neutral Tones, Flooring Background', '9209', 'light-oak-parquet-with-natural-wood-grain-and-pale-neutral-tones-flooring-background'],
  ['light-linen', 'Layered Beige and Sheer Curtains with Soft Window Light, Neutral Interior Background', '28864', 'layered-beige-and-sheer-curtains-with-soft-window-light-neutral-interior-background'],
  ['light-sheer', 'Sheer Curtains with Gentle Sunlight and Soft Shadows, Minimal Interior Background', '38901', 'sheer-curtains-with-gentle-sunlight-and-soft-shadows-minimal-interior-background'],
  ['light-shadow', 'Sunlight and Soft Shadows on a Warm Beige Wall, Minimal Interior Background', '38904', 'sunlight-and-soft-shadows-on-a-warm-beige-wall-minimal-interior-background'],
  ['stillness-bed', 'Minimal Bedroom With Bedside Lamp and Striped Bedding', '44106', 'minimal-bedroom-with-bedside-lamp-and-striped-bedding'],
  ['stillness-bed-detail', 'Bedroom Styling with Black Nightstand and Dome Lamp beside Sheer Curtains', '38921', 'bedroom-styling-with-black-nightstand-and-dome-lamp-beside-sheer-curtains'],
  ['arch-stair', 'Minimal Stone Architecture with Narrow Opening and Blue Sky', '31153', 'minimal-stone-architecture-with-narrow-opening-and-blue-sky'],
  ['arch-facade', 'Modern white building, EDP Headquarters of architect Aires Mateus, Lisbon, Portugal', '8579', 'modern-white-building-edp-headquarters-of-architect-aires-mateus-lisbon-portugal'],
  ['coast', 'Cliffside Homes and Boats Along the Amalfi Coast', '12901', 'cliffside-homes-and-boats-along-the-amalfi-coast'],
  ['walnut-shelf', 'Minimalist oak bookshelf with silver metal objects', '42628', 'minimalist-oak-bookshelf-with-silver-metal-objects'],
  ['walnut-shelf-books', 'Oak bookshelf with black vase and decorative objects', '42638', 'oak-bookshelf-with-black-vase-and-decorative-objects'],
  ['linen-pillows', 'Close-Up of Textured Throw Pillows on a Beige Sofa', '33260', 'close-up-of-textured-throw-pillows-on-a-beige-sofa'],
  ['sculpt-lamp', 'Cloud Dancer Minimal White Interior with Curved Sculptural Object', '41234', 'cloud-dancer-minimal-white-interior-with-curved-sculptural-object'],
  ['plaster-texture', 'Swirled Beige Plaster Finish, Soft Neutral Wall Texture for Interior Design', '31082', 'swirled-beige-plaster-finish-soft-neutral-wall-texture-for-interior-design'],
];

function creditsPage() {
  const prefix = '';
  const rows = creditRows
    .map(
      ([used, title, id, slug]) => `<tr>
        <td data-label="Asset"><code>${esc(used)}</code></td>
        <td data-label="Photograph">${esc(title)}</td>
        <td data-label="Source"><a href="https://kaboompics.com/photo/${id}/${slug}" target="_blank" rel="noopener noreferrer">kaboompics.com/photo/${id} ↗</a></td>
      </tr>`
    )
    .join('');

  const main = `
<main id="main">
  ${pageHead(prefix, {
    crumb: [{ label: 'Home', href: 'index.html' }, { label: 'Image Credits' }],
    eyebrow: 'Credits & Licences',
    title: 'Sources & <em>credits.</em>',
    lede: 'AURELLE is a concept website for a fictional brand. Every photograph below was downloaded from Kaboompics, converted to WebP (with AVIF derivatives for the full-bleed heroes) and self-hosted for this demonstration. All other copy, dimensions and finishes are original placeholder content.',
  })}
  <section class="section section--tight" aria-label="Photography credits">
    <div class="container">
      <div class="prose prose--credits reveal">
        <h2 class="display display--md">Photography</h2>
        <p>All photographs are by the Kaboompics team and contributors, used under the <a href="https://kaboompics.com/page/license" target="_blank" rel="noopener noreferrer">Kaboompics license</a>, which permits free use in personal and commercial projects. Images have been resized and re-encoded as responsive WebP files (plus AVIF variants for the full-bleed hero photographs); no other alterations were made beyond the cropping applied in the browser layout.</p>
      </div>
      <div class="table-wrap reveal">
        <table class="credits-table">
          <caption class="visually-hidden">Photographs used on this website</caption>
          <thead><tr><th scope="col">Asset</th><th scope="col">Photograph</th><th scope="col">Source</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="prose prose--credits reveal">
        <h2 class="display display--md">Typography</h2>
        <p><strong>Cormorant Garamond</strong> and <strong>DM Sans</strong> are self-hosted from Google Fonts under the <a href="https://openfontlicense.org/" target="_blank" rel="noopener noreferrer">SIL Open Font License 1.1</a>. Licence texts are included in <code>assets/fonts/</code>.</p>
        <h2 class="display display--md">Software</h2>
        <p><a href="https://motion.dev/" target="_blank" rel="noopener noreferrer">Motion</a> (MIT licence) powers the interface animation and is bundled locally. <a href="https://esbuild.github.io/" target="_blank" rel="noopener noreferrer">esbuild</a> (MIT) bundles Motion at build time. The site has no runtime third-party requests.</p>
        <h2 class="display display--md">Content notice</h2>
        <p>AURELLE, its founder, products, prices, addresses and testimonials are fictional and were supplied or written for this concept. Prices are indicative, currencies are converted using fixed illustrative rates, and the contact, newsletter and bag features are front-end demonstrations that do not transmit or store data on a server.</p>
      </div>
    </div>
  </section>
</main>`;

  return {
    title: 'Image Credits & Licences',
    description: 'Photography sources, font licences and software credits for the AURELLE concept website.',
    depth: 0,
    current: '',
    overlay: false,
    main,
  };
}

export {
  homePage,
  collectionsPage,
  cataloguePage,
  spacesPage,
  storyPage,
  journalPage,
  contactPage,
  notFoundPage,
  creditsPage,
  closingCta,
};
