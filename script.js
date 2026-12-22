/* ==========================================================================
   Personal Archive & Reading Blog — Application Script
   Pure vanilla JavaScript (read-only public blog & bookshelf) with:
   - Spine Shelf (physical wooden bookcase with upright spines)
   - Cover Shelf (yearly & monthly recap with floating bracketed shelves)
   - Grid View (classic cover grid)
   - Clickable editorial preview cards & full-text reader modal
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Constants & Published Content
  ------------------------------------------------------------------------ */
  const STORAGE_KEYS = {
    VIEW_MODE: 'personalArchive.booksViewMode',
    COVER_COLORS: 'personalArchive.coverColors.v1',
  };

  const COVER_TONES = ['sage', 'sky', 'eucalyptus', 'slate', 'linen', 'clay'];

  const SPINE_PRESETS = [
    '#6B846B', // Sage Green
    '#7FA6C2', // Soft Sky Blue
    '#B8735B', // Muted Terracotta
    '#E9DFCE', // Warm Cream
    '#2E4057', // Deep Navy
    '#4E3B31', // Warm Espresso
    '#6C4A5E', // Dusty Plum
    '#B98B48', // Warm Ochre
  ];

  const SPINE_FONT_STYLES = [
    'spine-font-serif',
    'spine-font-italic',
    'spine-font-boldsans',
    'spine-font-editorial',
  ];

  const SPINE_TRIM_STYLES = [
    'spine-trim-gold',
    'spine-trim-silver',
    'spine-trim-cream',
    'spine-trim-raised',
  ];

  const MONTH_NAMES = {
    '01': 'January',
    '02': 'February',
    '03': 'March',
    '04': 'April',
    '05': 'May',
    '06': 'June',
    '07': 'July',
    '08': 'August',
    '09': 'September',
    '10': 'October',
    '11': 'November',
    '12': 'December',
  };

  const PUBLISHED_BOOKS = Array.isArray(window.GOODREADS_BOOKS)
    ? window.GOODREADS_BOOKS
    : [];

  const PUBLISHED_THOUGHTS = Array.isArray(window.PUBLISHED_THOUGHTS)
    ? window.PUBLISHED_THOUGHTS
    : [];

  /* ------------------------------------------------------------------------
     Application State
  ------------------------------------------------------------------------ */
  const state = {
    activeTab: 'about',
    viewMode: 'shelf', // 'shelf' | 'recap' | 'grid'
    bookFilter: 'all',
    bookSearch: '',
    recapMode: 'year', // 'year' | 'month'
    recapYear: '',
    recapMonth: '',
    books: [],
    thoughts: [],
    resizeTimer: null,
  };

  /* ------------------------------------------------------------------------
     DOM References
  ------------------------------------------------------------------------ */
  const dom = {
    // Navigation
    brandHomeLink: document.getElementById('brand-home-link'),
    navTabs: Array.from(document.querySelectorAll('.nav-tab')),
    tabPanels: {
      about: document.getElementById('panel-about'),
      reading: document.getElementById('panel-reading'),
      thoughts: document.getElementById('panel-thoughts'),
    },

    // Bookshelf & View Toggle
    bookshelfSummary: document.getElementById('bookshelf-summary'),
    viewToggleButtons: Array.from(document.querySelectorAll('.view-toggle-btn')),
    bookshelfControls: document.getElementById('bookshelf-controls'),
    bookcaseLegend: document.getElementById('bookcase-legend'),
    bookcaseShelf: document.getElementById('bookcase-shelf'),
    bookshelfGrid: document.getElementById('bookshelf-grid'),
    bookshelfEmpty: document.getElementById('bookshelf-empty'),
    bookshelfEmptyText: document.getElementById('bookshelf-empty-text'),
    bookshelfSearchInput: document.getElementById('bookshelf-search-input'),
    filterButtons: Array.from(document.querySelectorAll('.filter-pill')),
    countAll: document.getElementById('count-all'),
    countReading: document.getElementById('count-reading'),
    countRead: document.getElementById('count-read'),
    spineTooltip: document.getElementById('spine-tooltip'),

    // Cover Shelf / Recap Controls & Frame
    recapControls: document.getElementById('recap-controls'),
    recapModeButtons: Array.from(document.querySelectorAll('.recap-mode-btn')),
    recapYearSelect: document.getElementById('recap-year-select'),
    recapMonthGroup: document.getElementById('recap-month-group'),
    recapMonthSelect: document.getElementById('recap-month-select'),
    recapShelfFrame: document.getElementById('recap-shelf-frame'),
    recapFrameTitle: document.getElementById('recap-frame-title'),
    recapFrameCount: document.getElementById('recap-frame-count'),
    recapShelves: document.getElementById('recap-shelves'),
    recapEmpty: document.getElementById('recap-empty'),

    // Book Detail Modal (Read-Only)
    bookDetailModal: document.getElementById('book-detail-modal'),
    detailCoverSlot: document.getElementById('detail-cover-slot'),
    detailBadges: document.getElementById('detail-badges'),
    detailBookTitle: document.getElementById('detail-book-title'),
    detailBookAuthor: document.getElementById('detail-book-author'),
    detailBookRating: document.getElementById('detail-book-rating'),
    detailBookDate: document.getElementById('detail-book-date'),
    detailBookNote: document.getElementById('detail-book-note'),

    // Thoughts Feed & Reader Modal (Read-Only)
    thoughtsFeed: document.getElementById('thoughts-feed'),
    thoughtsEmpty: document.getElementById('thoughts-empty'),
    thoughtDetailModal: document.getElementById('thought-detail-modal'),
    thoughtDetailDate: document.getElementById('thought-detail-date'),
    thoughtDetailTitle: document.getElementById('thought-detail-title'),
    thoughtDetailBody: document.getElementById('thought-detail-body'),

    // Footer
    footerYear: document.getElementById('footer-year'),
  };

  /* ------------------------------------------------------------------------
     Utility Helpers
  ------------------------------------------------------------------------ */
  function createId(prefix) {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return `${prefix}-${window.crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function stableHash(str) {
    let hash = 0;
    const text = String(str || 'book');
    for (let i = 0; i < text.length; i += 1) {
      hash = (hash * 31 + text.charCodeAt(i)) % 100003;
    }
    return Math.abs(hash);
  }

  function sanitizeDateFinished(raw) {
    const str = String(raw || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      return str;
    }
    // Accept YYYY/MM/DD just in case
    const slashMatch = str.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
    if (slashMatch) {
      return `${slashMatch[1]}-${slashMatch[2].padStart(2, '0')}-${slashMatch[3].padStart(2, '0')}`;
    }
    return '';
  }

  function formatDate(dateInput) {
    const raw = String(dateInput || '').trim();
    if (!raw) return '';
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T12:00:00Z` : raw;
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  function pickCoverTone(seedText, explicitTone) {
    if (explicitTone && COVER_TONES.includes(explicitTone)) {
      return explicitTone;
    }
    return COVER_TONES[stableHash(seedText) % COVER_TONES.length];
  }

  function sanitizeHexColor(value, fallbackSeed) {
    const str = String(value || '').trim();
    if (/^#[0-9a-fA-F]{6}$/.test(str)) {
      return str.toUpperCase();
    }
    return SPINE_PRESETS[stableHash(fallbackSeed) % SPINE_PRESETS.length];
  }

  function getSpineInkColor(hexColor) {
    const hex = String(hexColor || '#6B846B').replace('#', '');
    if (hex.length !== 6) return '#FAF6F0';
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
    return luminance > 0.68 ? '#3A322C' : '#FAF6F0';
  }

  function getSpineSeed(book) {
    return `${book.title || ''}|${book.author || ''}`;
  }

  function getSpineStyleClasses(book) {
    const seed = getSpineSeed(book);
    const fontClass =
      SPINE_FONT_STYLES[stableHash(`${seed}:font`) % SPINE_FONT_STYLES.length];
    const trimClass =
      SPINE_TRIM_STYLES[stableHash(`${seed}:trim`) % SPINE_TRIM_STYLES.length];
    return [fontClass, trimClass];
  }

  function getSpineWidth(book, isCompact) {
    const pages = Number(book.pages) || 0;
    const seed = getSpineSeed(book);
    let width;
    if (pages > 0) {
      // Scale naturally from 26px to 44px based on page count
      const clamped = Math.max(90, Math.min(580, pages));
      width = Math.round(26 + ((clamped - 90) / (580 - 90)) * 18);
    } else {
      width = 27 + (stableHash(`${seed}:w`) % 15);
    }
    if (isCompact) {
      return Math.max(26, Math.min(40, Math.round(width * 0.92)));
    }
    return Math.max(26, Math.min(44, width));
  }

  function getSpineHeight(book, isCompact) {
    const explicit = Number(book.spineHeight) || 0;
    const seed = getSpineSeed(book);
    let height;
    if (explicit >= 160 && explicit <= 205) {
      height = Math.round(explicit);
    } else {
      height = 160 + (stableHash(`${seed}:h`) % 42);
      const pages = Number(book.pages) || 0;
      if (pages >= 400) height = Math.min(205, height + 5);
    }
    if (isCompact) {
      return Math.max(160, Math.min(200, Math.round(height * 0.96)));
    }
    return Math.max(160, Math.min(205, height));
  }

  /* ------------------------------------------------------------------------
     Lightweight Canvas Cover-Color Sampler (Graceful Cozy Fallback)
  ------------------------------------------------------------------------ */
  const coverColorState = {
    cache: {},
    inFlight: new Set(),
    queue: [],
    active: 0,
    maxConcurrent: 3,
  };

  function loadCoverColorCache() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.COVER_COLORS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          coverColorState.cache = parsed;
        }
      }
    } catch (_err) {
      coverColorState.cache = {};
    }
  }

  function saveCoverColorCache() {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.COVER_COLORS,
        JSON.stringify(coverColorState.cache)
      );
    } catch (_err) {
      // Non-fatal
    }
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }

  function hslToHex(h, s, l) {
    const hue2rgb = (p, q, t) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    let r;
    let g;
    let b;
    if (s === 0) {
      r = l;
      g = l;
      b = l;
    } else {
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    const toHex = (x) =>
      Math.max(0, Math.min(255, Math.round(x * 255)))
        .toString(16)
        .padStart(2, '0')
        .toUpperCase();
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function harmonizeBookClothHex(r, g, b) {
    // Gently soften neon saturation and extreme lightness so sampled colors
    // harmonize with the warm wooden bookcase and remain legible.
    const [h, s, l] = rgbToHsl(r, g, b);
    const cozyS = Math.min(0.42, Math.max(0.14, s * 0.65));
    const cozyL = Math.min(0.54, Math.max(0.24, l * 0.88));
    return hslToHex(h, cozyS, cozyL);
  }

  function applySpineColorToDom(btn, surface, hexColor) {
    const inkColor = getSpineInkColor(hexColor);
    const isLight = inkColor === '#3A322C';
    btn.classList.toggle('spine-is-light', isLight);
    surface.style.setProperty('--spine-bg', hexColor);
    surface.style.setProperty('--spine-ink', inkColor);
    surface.style.backgroundColor = hexColor;
    surface.style.color = inkColor;
  }

  function drainCoverColorQueue() {
    while (
      coverColorState.active < coverColorState.maxConcurrent &&
      coverColorState.queue.length > 0
    ) {
      const task = coverColorState.queue.shift();
      if (!task || !task.coverUrl) continue;

      // If cached while queued, apply immediately
      const cached = coverColorState.cache[task.coverUrl];
      if (cached) {
        if (cached !== 'none' && task.btn.isConnected) {
          applySpineColorToDom(task.btn, task.surface, cached);
        }
        continue;
      }

      if (coverColorState.inFlight.has(task.coverUrl)) continue;
      coverColorState.inFlight.add(task.coverUrl);
      coverColorState.active += 1;

      const img = new Image();
      img.crossOrigin = 'anonymous';

      const finish = (sampledHex) => {
        coverColorState.inFlight.delete(task.coverUrl);
        coverColorState.active = Math.max(0, coverColorState.active - 1);
        coverColorState.cache[task.coverUrl] = sampledHex || 'none';
        saveCoverColorCache();
        if (sampledHex && task.btn.isConnected) {
          applySpineColorToDom(task.btn, task.surface, sampledHex);
        }
        drainCoverColorQueue();
      };

      img.addEventListener('load', () => {
        try {
          if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
            finish(null);
            return;
          }
          const canvas = document.createElement('canvas');
          canvas.width = 16;
          canvas.height = 16;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) {
            finish(null);
            return;
          }
          ctx.drawImage(img, 0, 0, 16, 16);
          const pixels = ctx.getImageData(0, 0, 16, 16).data;

          let rSum = 0;
          let gSum = 0;
          let bSum = 0;
          let weightSum = 0;

          for (let i = 0; i < pixels.length; i += 4) {
            const a = pixels[i + 3];
            if (a < 180) continue;
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            // Weight more colorful, non-extreme pixels higher
            const chroma = max - min;
            const isNearWhite = r > 235 && g > 235 && b > 235;
            const isNearBlack = r < 22 && g < 22 && b < 22;
            const weight = isNearWhite || isNearBlack ? 0.15 : 1 + chroma / 90;
            rSum += r * weight;
            gSum += g * weight;
            bSum += b * weight;
            weightSum += weight;
          }

          if (weightSum > 0) {
            const hex = harmonizeBookClothHex(
              rSum / weightSum,
              gSum / weightSum,
              bSum / weightSum
            );
            finish(hex);
          } else {
            finish(null);
          }
        } catch (_corsErr) {
          // Graceful fallback when cover host disallows CORS pixel access
          finish(null);
        }
      });

      img.addEventListener('error', () => finish(null));
      img.src = task.coverUrl;
    }
  }

  function queueCoverColorSample(book, btn, surface) {
    if (!book.coverUrl || book.hasCustomSpineColor || book.spineImageUrl) return;
    const cached = coverColorState.cache[book.coverUrl];
    if (cached) {
      if (cached !== 'none') {
        applySpineColorToDom(btn, surface, cached);
      }
      return;
    }
    coverColorState.queue.push({ coverUrl: book.coverUrl, btn, surface });
    drainCoverColorQueue();
  }

  function sanitizeImageUrl(url) {
    const trimmed = String(url || '').trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (
      /^(\.\/|images\/|assets\/|[a-zA-Z0-9_-]+\/)?[a-zA-Z0-9._/-]+\.(png|jpe?g|webp|gif|avif|svg)$/i.test(
        trimmed
      )
    ) {
      return trimmed;
    }
    return '';
  }

  function appendFormattedInlineText(parentEl, text) {
    const str = String(text || '');
    const pattern = /\*([^*\n]+?)\*/g;
    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(str)) !== null) {
      const inner = match[1];
      if (!inner || /^\s|\s$/.test(inner)) {
        continue;
      }
      if (match.index > lastIndex) {
        parentEl.appendChild(document.createTextNode(str.slice(lastIndex, match.index)));
      }
      const em = document.createElement('em');
      em.textContent = inner;
      parentEl.appendChild(em);
      lastIndex = pattern.lastIndex;
    }

    if (lastIndex < str.length) {
      parentEl.appendChild(document.createTextNode(str.slice(lastIndex)));
    }
  }

  function renderParagraphs(container, text, emptyFallbackText) {
    container.innerHTML = '';
    const cleaned = String(text || '').trim();
    if (!cleaned) {
      if (emptyFallbackText) {
        const p = document.createElement('p');
        p.className = 'detail-note-empty';
        p.textContent = emptyFallbackText;
        container.appendChild(p);
      }
      return;
    }

    const paragraphs = cleaned.split(/\n\s*\n/);
    paragraphs.forEach((chunk) => {
      const trimmedChunk = chunk.trim();
      if (!trimmedChunk) return;
      const p = document.createElement('p');
      appendFormattedInlineText(p, trimmedChunk);
      container.appendChild(p);
    });
  }

  /* ------------------------------------------------------------------------
     Published Content Loader (Read-Only)
  ------------------------------------------------------------------------ */
  function loadPublishedContent() {
    try {
      const savedView = window.localStorage.getItem(STORAGE_KEYS.VIEW_MODE);
      if (savedView === 'shelf' || savedView === 'recap' || savedView === 'grid') {
        state.viewMode = savedView;
      }
    } catch (_err) {
      state.viewMode = 'shelf';
    }

    state.books = PUBLISHED_BOOKS.map(normalizeBook);
    state.thoughts = PUBLISHED_THOUGHTS.map(normalizeThought);
  }

  function saveViewMode() {
    try {
      window.localStorage.setItem(STORAGE_KEYS.VIEW_MODE, state.viewMode);
    } catch (_err) {
      // Non-fatal
    }
  }

  function normalizeBook(raw) {
    const title = String(raw && raw.title ? raw.title : 'Untitled Book').trim();
    const author = String(raw && raw.author ? raw.author : 'Unknown Author').trim();
    const status = raw && raw.status === 'Read' ? 'Read' : 'Currently Reading';
    const parsedRating = Number(raw && raw.rating);
    const rating =
      Number.isFinite(parsedRating) && parsedRating >= 0.5 && parsedRating <= 5
        ? Math.round(parsedRating * 2) / 2
        : 0;

    const parsedPages = Number(raw && raw.pages);
    const pages =
      Number.isFinite(parsedPages) && parsedPages > 0
        ? Math.min(3000, Math.round(parsedPages))
        : 0;

    const parsedHeight = Number(raw && raw.spineHeight);
    const spineHeight =
      Number.isFinite(parsedHeight) && parsedHeight >= 150 && parsedHeight <= 220
        ? Math.round(parsedHeight)
        : 0;

    const spineColor = sanitizeHexColor(raw && raw.spineColor, title);
    const dateFinished = sanitizeDateFinished(
      raw && (raw.dateFinished || raw.dateRead)
    );

    return {
      id: raw && raw.id ? String(raw.id) : createId('book'),
      title,
      author,
      coverUrl: sanitizeImageUrl(raw && raw.coverUrl),
      spineImageUrl: sanitizeImageUrl(raw && raw.spineImageUrl),
      status,
      rating,
      pages,
      spineColor,
      spineHeight,
      hasCustomSpineColor: Boolean(raw && raw.hasCustomSpineColor),
      note: String(raw && raw.note ? raw.note : '').trim(),
      dateFinished,
      tone: pickCoverTone(title, raw && raw.tone),
      isExample: Boolean(raw && raw.isExample),
      createdAt:
        raw && raw.createdAt && !Number.isNaN(new Date(raw.createdAt).getTime())
          ? raw.createdAt
          : new Date().toISOString(),
    };
  }

  function normalizeThought(raw) {
    return {
      id: raw && raw.id ? String(raw.id) : createId('thought'),
      title: String(raw && raw.title ? raw.title : '').trim(),
      body: String(raw && raw.body ? raw.body : '').trim(),
      createdAt:
        raw && raw.createdAt && !Number.isNaN(new Date(raw.createdAt).getTime())
          ? raw.createdAt
          : new Date().toISOString(),
    };
  }

  /* ------------------------------------------------------------------------
     Tab Navigation
  ------------------------------------------------------------------------ */
  function switchTab(tabName, updateHash = true) {
    const validTabs = ['about', 'reading', 'thoughts'];
    const nextTab = validTabs.includes(tabName) ? tabName : 'about';
    state.activeTab = nextTab;

    hideSpineTooltip();

    dom.navTabs.forEach((btn) => {
      const isSelected = btn.dataset.tab === nextTab;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });

    Object.entries(dom.tabPanels).forEach(([key, panel]) => {
      const isActive = key === nextTab;
      panel.hidden = !isActive;
      panel.classList.toggle('is-active', isActive);
    });

    if (nextTab === 'reading' && (state.viewMode === 'shelf' || state.viewMode === 'recap')) {
      window.requestAnimationFrame(() => renderBookshelf());
    }

    if (updateHash && window.location.hash !== `#${nextTab}`) {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', `#${nextTab}`);
      } else {
        window.location.hash = nextTab;
      }
    }
  }

  function readTabFromHash() {
    const hash = window.location.hash.replace(/^#/, '').toLowerCase();
    if (['about', 'reading', 'thoughts'].includes(hash)) {
      return hash;
    }
    return 'about';
  }

  /* ------------------------------------------------------------------------
     Modal Management
  ------------------------------------------------------------------------ */
  function openModal(modalEl, focusEl) {
    hideSpineTooltip();
    modalEl.hidden = false;
    document.body.classList.add('modal-open');
    if (focusEl) {
      window.requestAnimationFrame(() => focusEl.focus());
    }
  }

  function closeModal(modalEl) {
    modalEl.hidden = true;
    const anyStillOpen = Array.from(document.querySelectorAll('.modal-backdrop')).some(
      (backdrop) => !backdrop.hidden
    );
    if (!anyStillOpen) {
      document.body.classList.remove('modal-open');
    }
  }

  function closeTopmostModal() {
    const openModals = Array.from(document.querySelectorAll('.modal-backdrop')).filter(
      (backdrop) => !backdrop.hidden
    );
    if (openModals.length > 0) {
      closeModal(openModals[openModals.length - 1]);
    }
  }

  /* ------------------------------------------------------------------------
     Shared Book UI Builders
  ------------------------------------------------------------------------ */
  function buildGeneratedCover(book) {
    const cover = document.createElement('div');
    const hasCustomColor = Boolean(book.spineColor);

    if (hasCustomColor) {
      cover.className = 'generated-cover';
      cover.style.background = `linear-gradient(155deg, ${book.spineColor} 0%, ${book.spineColor}DD 100%)`;
      cover.style.color = getSpineInkColor(book.spineColor);
    } else {
      const tone = pickCoverTone(book.title, book.tone);
      cover.className = `generated-cover cover-tone-${tone}`;
    }

    const inner = document.createElement('div');
    inner.className = 'generated-cover-inner';
    if (hasCustomColor && getSpineInkColor(book.spineColor) === '#3A322C') {
      inner.style.borderColor = 'rgba(58, 50, 44, 0.25)';
    }

    const ornament = document.createElement('span');
    ornament.className = 'generated-cover-ornament';
    ornament.setAttribute('aria-hidden', 'true');
    ornament.textContent = '✦';

    const titleEl = document.createElement('span');
    titleEl.className = 'generated-cover-title';
    titleEl.textContent = book.title;
    if (hasCustomColor) titleEl.style.color = 'inherit';

    const authorEl = document.createElement('span');
    authorEl.className = 'generated-cover-author';
    authorEl.textContent = book.author;
    if (hasCustomColor) authorEl.style.color = 'inherit';

    inner.appendChild(ornament);
    inner.appendChild(titleEl);
    inner.appendChild(authorEl);
    cover.appendChild(inner);
    return cover;
  }

  function buildCoverElement(book) {
    const wrap = document.createElement('div');
    wrap.className = 'book-cover-wrap';

    // Always render the titled cloth cover immediately underneath so covers
    // never look blank while remote images load or if an edition has no cover.
    wrap.appendChild(buildGeneratedCover(book));

    if (book.coverUrl) {
      const img = document.createElement('img');
      img.className = 'book-cover-img';
      img.src = book.coverUrl;
      img.alt = `Cover of ${book.title} by ${book.author}`;
      img.loading = 'lazy';

      img.addEventListener('load', () => {
        if (img.naturalWidth > 1 && img.naturalHeight > 1) {
          img.classList.add('is-loaded');
        } else {
          img.remove();
        }
      });

      img.addEventListener('error', () => {
        img.remove();
      });

      wrap.appendChild(img);
    }

    return wrap;
  }

  function buildRatingElement(rating, showNumericText = false) {
    const row = document.createElement('div');
    row.className = showNumericText ? 'detail-rating' : 'book-rating-row';

    if (!rating || rating < 0.5) {
      const unrated = document.createElement('span');
      unrated.className = 'unrated-label';
      unrated.textContent = 'Not yet rated';
      row.appendChild(unrated);
      return row;
    }

    row.setAttribute('aria-label', `Rated ${rating} out of 5 stars`);
    for (let i = 1; i <= 5; i += 1) {
      const star = document.createElement('span');
      let starClass = 'star-char';
      if (rating >= i) {
        starClass += ' is-filled';
      } else if (rating >= i - 0.5) {
        starClass += ' is-half';
      }
      star.className = starClass;
      star.setAttribute('aria-hidden', 'true');
      star.textContent = '★';
      row.appendChild(star);
    }

    if (showNumericText) {
      const label = document.createElement('span');
      label.className = 'detail-rating-text';
      label.textContent = `${rating} / 5`;
      row.appendChild(label);
    }

    return row;
  }

  function buildStatusBadge(status) {
    const badge = document.createElement('span');
    const isReading = status === 'Currently Reading';
    badge.className = `status-badge ${isReading ? 'status-badge-reading' : 'status-badge-read'}`;
    badge.textContent = isReading ? 'Currently Reading' : 'Read';
    return badge;
  }

  /* ------------------------------------------------------------------------
     Floating Hover Tooltip (Spine Shelf & Cover Shelf)
  ------------------------------------------------------------------------ */
  function showSpineTooltip(book, anchorEl) {
    if (!dom.spineTooltip || !anchorEl) return;

    dom.spineTooltip.innerHTML = '';

    const titleEl = document.createElement('p');
    titleEl.className = 'spine-tooltip-title';
    titleEl.textContent = book.title;

    const authorEl = document.createElement('p');
    authorEl.className = 'spine-tooltip-author';
    authorEl.textContent = book.author;

    const metaRow = document.createElement('div');
    metaRow.className = 'spine-tooltip-meta';
    metaRow.appendChild(buildRatingElement(book.rating, false));
    metaRow.appendChild(buildStatusBadge(book.status));

    dom.spineTooltip.appendChild(titleEl);
    dom.spineTooltip.appendChild(authorEl);
    dom.spineTooltip.appendChild(metaRow);

    dom.spineTooltip.hidden = false;

    const anchorRect = anchorEl.getBoundingClientRect();
    const tipRect = dom.spineTooltip.getBoundingClientRect();
    const margin = 10;

    let left = anchorRect.left + anchorRect.width / 2 - tipRect.width / 2;
    left = Math.max(margin, Math.min(window.innerWidth - tipRect.width - margin, left));

    let top = anchorRect.top - tipRect.height - 12;
    if (top < 78) {
      top = anchorRect.bottom + 10;
    }

    dom.spineTooltip.style.left = `${Math.round(left)}px`;
    dom.spineTooltip.style.top = `${Math.round(top)}px`;
  }

  function hideSpineTooltip() {
    if (dom.spineTooltip) {
      dom.spineTooltip.hidden = true;
    }
  }

  /* ------------------------------------------------------------------------
     Bookshelf Rendering (Spine Shelf + Cover Shelf Recap + Grid View)
  ------------------------------------------------------------------------ */
  function getFilteredBooks() {
    const query = state.bookSearch.trim().toLowerCase();

    return state.books
      .filter((book) =>
        state.bookFilter === 'all' ? true : book.status === state.bookFilter
      )
      .filter((book) => {
        if (!query) return true;
        return (
          book.title.toLowerCase().includes(query) ||
          book.author.toLowerCase().includes(query)
        );
      })
      .slice()
      .sort((a, b) => {
        if (state.bookFilter === 'all' && a.status !== b.status) {
          return a.status === 'Currently Reading' ? -1 : 1;
        }
        const dateA = a.dateFinished ? `${a.dateFinished}T12:00:00Z` : a.createdAt;
        const dateB = b.dateFinished ? `${b.dateFinished}T12:00:00Z` : b.createdAt;
        return new Date(dateB).getTime() - new Date(dateA).getTime();
      });
  }

  function buildSpineElement(book, width, height) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const [fontClass, trimClass] = getSpineStyleClasses(book);
    btn.className = `book-spine ${fontClass} ${trimClass}${book.status === 'Currently Reading' ? ' is-reading' : ''}`;
    btn.style.width = `${width}px`;
    btn.style.height = `${height}px`;
    btn.setAttribute(
      'aria-label',
      `${book.title} by ${book.author}${book.rating ? `, rated ${book.rating} of 5` : ''}, ${book.status}`
    );

    if (book.status === 'Currently Reading') {
      const ribbon = document.createElement('span');
      ribbon.className = 'spine-ribbon';
      ribbon.setAttribute('aria-hidden', 'true');
      btn.appendChild(ribbon);
    }

    const surface = document.createElement('div');
    surface.className = 'spine-surface';
    const fallbackColor = sanitizeHexColor(book.spineColor, getSpineSeed(book));
    applySpineColorToDom(btn, surface, fallbackColor);

    const titleSize = width <= 29 ? '0.7rem' : width >= 40 ? '0.84rem' : '0.76rem';
    surface.style.setProperty('--spine-title-size', titleSize);

    if (book.spineImageUrl) {
      surface.classList.add('has-spine-image');
      surface.style.backgroundImage = `url("${book.spineImageUrl.replace(/"/g, '%22')}")`;
    } else {
      queueCoverColorSample(book, btn, surface);
    }

    const textWrap = document.createElement('span');
    textWrap.className = 'spine-text';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'spine-title';
    titleSpan.textContent = book.title;

    const authorSpan = document.createElement('span');
    authorSpan.className = 'spine-author';
    authorSpan.textContent = book.author;

    textWrap.appendChild(titleSpan);
    textWrap.appendChild(authorSpan);
    surface.appendChild(textWrap);
    btn.appendChild(surface);

    btn.addEventListener('mouseenter', () => {
      if (window.matchMedia('(hover: hover)').matches) {
        showSpineTooltip(book, btn);
      }
    });
    btn.addEventListener('mouseleave', hideSpineTooltip);
    btn.addEventListener('focus', () => showSpineTooltip(book, btn));
    btn.addEventListener('blur', hideSpineTooltip);
    btn.addEventListener('click', () => {
      hideSpineTooltip();
      openBookDetail(book.id);
    });

    return btn;
  }

  function renderShelfView(filteredBooks) {
    dom.bookcaseShelf.innerHTML = '';

    const isCompact = window.innerWidth <= 680;
    const gap = 3;
    const frameHorizontalInset = isCompact ? 48 : 68;
    const measuredWidth = dom.bookcaseShelf.clientWidth;
    const fallbackWidth = Math.min(980, window.innerWidth - 32);
    const availableRowWidth = Math.max(
      210,
      (measuredWidth > 120 ? measuredWidth : fallbackWidth) - frameHorizontalInset
    );

    const rows = [];
    let currentRow = [];
    let currentWidth = 0;

    filteredBooks.forEach((book) => {
      const width = getSpineWidth(book, isCompact);
      const height = getSpineHeight(book, isCompact);
      const needed = currentRow.length === 0 ? width : width + gap;

      if (currentRow.length > 0 && currentWidth + needed > availableRowWidth) {
        rows.push(currentRow);
        currentRow = [{ book, width, height }];
        currentWidth = width;
      } else {
        currentRow.push({ book, width, height });
        currentWidth += needed;
      }
    });

    if (currentRow.length > 0) {
      rows.push(currentRow);
    }

    const fragment = document.createDocumentFragment();

    rows.forEach((rowItems) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'bookcase-row';

      const bayEl = document.createElement('div');
      bayEl.className = 'bookcase-bay';

      const shelfBooksEl = document.createElement('div');
      shelfBooksEl.className = 'shelf-books';

      rowItems.forEach(({ book, width, height }) => {
        shelfBooksEl.appendChild(buildSpineElement(book, width, height));
      });

      const plankEl = document.createElement('div');
      plankEl.className = 'bookcase-plank';
      plankEl.setAttribute('aria-hidden', 'true');

      bayEl.appendChild(shelfBooksEl);
      rowEl.appendChild(bayEl);
      rowEl.appendChild(plankEl);
      fragment.appendChild(rowEl);
    });

    const basePlinth = document.createElement('div');
    basePlinth.className = 'bookcase-base';
    basePlinth.setAttribute('aria-hidden', 'true');
    fragment.appendChild(basePlinth);

    dom.bookcaseShelf.appendChild(fragment);
  }

  /* ------------------------------------------------------------------------
     Cover Shelf / Recap Shelf (By Year & By Month with Floating Brackets)
  ------------------------------------------------------------------------ */
  function getAvailableRecapYears() {
    const yearSet = new Set();
    state.books.forEach((book) => {
      if (book.status === 'Read' && book.dateFinished) {
        yearSet.add(book.dateFinished.slice(0, 4));
      }
    });
    return Array.from(yearSet).sort((a, b) => Number(b) - Number(a));
  }

  function getLatestMonthForYear(year) {
    const months = state.books
      .filter(
        (book) =>
          book.status === 'Read' &&
          book.dateFinished &&
          book.dateFinished.startsWith(`${year}-`)
      )
      .map((book) => book.dateFinished.slice(5, 7))
      .sort((a, b) => Number(b) - Number(a));

    if (months.length > 0) return months[0];
    return String(new Date().getMonth() + 1).padStart(2, '0');
  }

  function syncRecapSelectors() {
    const years = getAvailableRecapYears();
    const currentYearStr = String(new Date().getFullYear());
    const defaultYear = years.length > 0 ? years[0] : currentYearStr;

    if (!state.recapYear) {
      state.recapYear = defaultYear;
    }

    if (state.recapMode === 'month' && state.recapYear === 'all') {
      state.recapYear = defaultYear;
    }

    if (state.recapYear !== 'all' && years.length > 0 && !years.includes(state.recapYear)) {
      state.recapYear = defaultYear;
    }

    if (!state.recapMonth) {
      state.recapMonth = getLatestMonthForYear(
        state.recapYear === 'all' ? defaultYear : state.recapYear
      );
    }

    // Rebuild Year <select> options
    dom.recapYearSelect.innerHTML = '';

    if (state.recapMode === 'year') {
      const allOpt = document.createElement('option');
      allOpt.value = 'all';
      allOpt.textContent = 'All Years';
      dom.recapYearSelect.appendChild(allOpt);
    }

    const displayYears = years.length > 0 ? years : [currentYearStr];
    displayYears.forEach((yr) => {
      const opt = document.createElement('option');
      opt.value = yr;
      opt.textContent = yr;
      dom.recapYearSelect.appendChild(opt);
    });

    dom.recapYearSelect.value = state.recapYear;
    dom.recapMonthSelect.value = state.recapMonth;
    dom.recapMonthGroup.hidden = state.recapMode !== 'month';

    dom.recapModeButtons.forEach((btn) => {
      const isSelected = btn.dataset.recapMode === state.recapMode;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    });
  }

  function renderRecapView() {
    syncRecapSelectors();

    const readBooks = state.books.filter((book) => book.status === 'Read');
    let matchingBooks = [];

    if (state.recapMode === 'month') {
      const prefix = `${state.recapYear}-${state.recapMonth}`;
      matchingBooks = readBooks.filter(
        (book) => book.dateFinished && book.dateFinished.startsWith(prefix)
      );
    } else if (state.recapYear === 'all') {
      matchingBooks = readBooks.slice();
    } else {
      matchingBooks = readBooks.filter(
        (book) => book.dateFinished && book.dateFinished.startsWith(`${state.recapYear}-`)
      );
    }

    // Sort newest finished first
    matchingBooks.sort((a, b) => {
      const da = a.dateFinished || '';
      const db = b.dateFinished || '';
      if (da !== db) return db.localeCompare(da);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    // Dynamic editorial frame header
    if (state.recapMode === 'month') {
      const monthName = MONTH_NAMES[state.recapMonth] || '';
      dom.recapFrameTitle.textContent = `${monthName} ${state.recapYear} Shelf`;
    } else if (state.recapYear === 'all') {
      dom.recapFrameTitle.textContent = "What's on my Shelf?";
    } else {
      dom.recapFrameTitle.textContent = `${state.recapYear} Reading Shelf`;
    }

    const count = matchingBooks.length;
    dom.recapFrameCount.textContent = `${count} ${count === 1 ? 'book' : 'books'} read`;

    dom.recapShelves.innerHTML = '';

    if (count === 0) {
      dom.recapEmpty.hidden = false;
      return;
    }

    dom.recapEmpty.hidden = true;

    // 5 covers per floating shelf on desktop, 4 covers per row on tablet & mobile
    const perRow = window.innerWidth >= 768 ? 5 : 4;
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < matchingBooks.length; i += perRow) {
      const chunk = matchingBooks.slice(i, i + perRow);

      const shelfRow = document.createElement('div');
      shelfRow.className = 'recap-shelf-row';

      const booksRow = document.createElement('div');
      booksRow.className = 'recap-row-books';

      chunk.forEach((book) => {
        const bookBtn = document.createElement('button');
        bookBtn.type = 'button';
        bookBtn.className = 'recap-book-btn';
        bookBtn.setAttribute(
          'aria-label',
          `${book.title} by ${book.author}${book.rating ? `, rated ${book.rating} of 5` : ''}`
        );
        bookBtn.appendChild(buildCoverElement(book));

        bookBtn.addEventListener('mouseenter', () => {
          if (window.matchMedia('(hover: hover)').matches) {
            showSpineTooltip(book, bookBtn);
          }
        });
        bookBtn.addEventListener('mouseleave', hideSpineTooltip);
        bookBtn.addEventListener('focus', () => showSpineTooltip(book, bookBtn));
        bookBtn.addEventListener('blur', hideSpineTooltip);
        bookBtn.addEventListener('click', () => {
          hideSpineTooltip();
          openBookDetail(book.id);
        });

        booksRow.appendChild(bookBtn);
      });

      const ledge = document.createElement('div');
      ledge.className = 'recap-ledge';
      ledge.setAttribute('aria-hidden', 'true');

      const brackets = document.createElement('div');
      brackets.className = 'recap-brackets';
      brackets.setAttribute('aria-hidden', 'true');

      const leftBracket = document.createElement('span');
      leftBracket.className = 'recap-bracket';
      const rightBracket = document.createElement('span');
      rightBracket.className = 'recap-bracket';

      brackets.appendChild(leftBracket);
      brackets.appendChild(rightBracket);

      shelfRow.appendChild(booksRow);
      shelfRow.appendChild(ledge);
      shelfRow.appendChild(brackets);
      fragment.appendChild(shelfRow);
    }

    dom.recapShelves.appendChild(fragment);
  }

  function renderGridView(filteredBooks) {
    dom.bookshelfGrid.innerHTML = '';

    const fragment = document.createDocumentFragment();
    filteredBooks.forEach((book) => {
      const slot = document.createElement('article');
      slot.className = 'book-slot';
      slot.tabIndex = 0;
      slot.setAttribute('role', 'button');
      slot.setAttribute('aria-label', `View details for ${book.title} by ${book.author}`);

      const stage = document.createElement('div');
      stage.className = 'book-stage';
      stage.appendChild(buildCoverElement(book));

      const shelf = document.createElement('div');
      shelf.className = 'shelf-ledge';
      shelf.setAttribute('aria-hidden', 'true');

      const meta = document.createElement('div');
      meta.className = 'book-meta';

      const titleEl = document.createElement('h3');
      titleEl.className = 'book-title';
      titleEl.textContent = book.title;

      const authorEl = document.createElement('p');
      authorEl.className = 'book-author';
      authorEl.textContent = book.author;

      const badges = document.createElement('div');
      badges.className = 'book-badges';
      badges.appendChild(buildStatusBadge(book.status));

      if (book.isExample) {
        const exampleTag = document.createElement('span');
        exampleTag.className = 'example-badge';
        exampleTag.textContent = 'Example';
        badges.appendChild(exampleTag);
      }

      meta.appendChild(titleEl);
      meta.appendChild(authorEl);
      meta.appendChild(buildRatingElement(book.rating, false));
      meta.appendChild(badges);

      slot.appendChild(stage);
      slot.appendChild(shelf);
      slot.appendChild(meta);

      const handleOpen = () => openBookDetail(book.id);
      slot.addEventListener('click', handleOpen);
      slot.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          handleOpen();
        }
      });

      fragment.appendChild(slot);
    });

    dom.bookshelfGrid.appendChild(fragment);
  }

  function renderBookshelf() {
    hideSpineTooltip();

    const totalCount = state.books.length;
    const readingCount = state.books.filter((b) => b.status === 'Currently Reading').length;
    const readCount = state.books.filter((b) => b.status === 'Read').length;

    dom.countAll.textContent = String(totalCount);
    dom.countReading.textContent = String(readingCount);
    dom.countRead.textContent = String(readCount);

    if (totalCount === 0) {
      dom.bookshelfSummary.textContent =
        'A personal shelf of books currently open and recently finished.';
    } else {
      const bookWord = totalCount === 1 ? 'book' : 'books';
      dom.bookshelfSummary.textContent = `${totalCount} ${bookWord} on the shelf · ${readingCount} currently reading · ${readCount} read`;
    }

    // Sync view toggle buttons
    dom.viewToggleButtons.forEach((btn) => {
      const isSelected = btn.dataset.view === state.viewMode;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    });

    // Cover Shelf (Recap) Mode
    if (state.viewMode === 'recap') {
      if (dom.bookshelfControls) dom.bookshelfControls.hidden = true;
      if (dom.bookcaseLegend) dom.bookcaseLegend.hidden = true;
      dom.bookcaseShelf.hidden = true;
      dom.bookshelfGrid.hidden = true;
      dom.bookshelfEmpty.hidden = true;
      if (dom.recapControls) dom.recapControls.hidden = false;
      if (dom.recapShelfFrame) dom.recapShelfFrame.hidden = false;
      renderRecapView();
      return;
    }

    // Spine Shelf or Grid Mode
    if (dom.recapControls) dom.recapControls.hidden = true;
    if (dom.recapShelfFrame) dom.recapShelfFrame.hidden = true;
    if (dom.bookshelfControls) dom.bookshelfControls.hidden = false;

    // Sync filter pill active states
    dom.filterButtons.forEach((btn) => {
      const isSelected = btn.dataset.filter === state.bookFilter;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });

    const filtered = getFilteredBooks();
    const query = state.bookSearch.trim();

    if (filtered.length === 0) {
      dom.bookcaseShelf.hidden = true;
      dom.bookshelfGrid.hidden = true;
      if (dom.bookcaseLegend) dom.bookcaseLegend.hidden = true;
      dom.bookshelfEmpty.hidden = false;

      if (query) {
        dom.bookshelfEmptyText.textContent = `No books matching "${query}".`;
      } else if (totalCount === 0) {
        dom.bookshelfEmptyText.textContent =
          'Your bookshelf is waiting for its first volume.';
      } else if (state.bookFilter === 'Currently Reading') {
        dom.bookshelfEmptyText.textContent =
          'No books currently open. Add what you are reading next.';
      } else {
        dom.bookshelfEmptyText.textContent =
          'No finished books in this section yet.';
      }
      return;
    }

    dom.bookshelfEmpty.hidden = true;

    if (state.viewMode === 'shelf') {
      dom.bookshelfGrid.hidden = true;
      dom.bookcaseShelf.hidden = false;
      if (dom.bookcaseLegend) dom.bookcaseLegend.hidden = false;
      renderShelfView(filtered);
    } else {
      dom.bookcaseShelf.hidden = true;
      if (dom.bookcaseLegend) dom.bookcaseLegend.hidden = true;
      dom.bookshelfGrid.hidden = false;
      renderGridView(filtered);
    }
  }

  /* ------------------------------------------------------------------------
     Book Detail Modal (Read-Only)
  ------------------------------------------------------------------------ */
  function openBookDetail(bookId) {
    const book = state.books.find((b) => b.id === bookId);
    if (!book) return;

    dom.detailCoverSlot.innerHTML = '';
    dom.detailCoverSlot.appendChild(buildCoverElement(book));

    dom.detailBadges.innerHTML = '';
    dom.detailBadges.appendChild(buildStatusBadge(book.status));

    dom.detailBookTitle.textContent = book.title;
    dom.detailBookAuthor.textContent = `by ${book.author}`;

    dom.detailBookRating.innerHTML = '';
    const ratingBlock = buildRatingElement(book.rating, true);
    dom.detailBookRating.replaceWith(ratingBlock);
    ratingBlock.id = 'detail-book-rating';
    dom.detailBookRating = ratingBlock;

    if (dom.detailBookDate) {
      const metaParts = [];
      if (book.pages > 0) metaParts.push(`${book.pages} pages`);
      const formattedFinishedDate = formatDate(book.dateFinished);
      if (formattedFinishedDate) metaParts.push(`Finished ${formattedFinishedDate}`);

      if (metaParts.length > 0) {
        dom.detailBookDate.textContent = metaParts.join(' · ');
        dom.detailBookDate.hidden = false;
      } else {
        dom.detailBookDate.textContent = '';
        dom.detailBookDate.hidden = true;
      }
    }

    renderParagraphs(dom.detailBookNote, book.note, 'No personal notes added yet.');

    const closeBtn = dom.bookDetailModal.querySelector('[data-close-modal]');
    openModal(dom.bookDetailModal, closeBtn);
  }

  /* ------------------------------------------------------------------------
     Thoughts Rendering & Reader Modal ("What's on My Mind" — Read-Only)
  ------------------------------------------------------------------------ */
  function buildThoughtExcerpt(bodyText) {
    return String(bodyText || '')
      .replace(/\s*\n+\s*/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function renderThoughts() {
    dom.thoughtsFeed.innerHTML = '';

    const sorted = state.thoughts
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (sorted.length === 0) {
      dom.thoughtsEmpty.hidden = false;
      return;
    }

    dom.thoughtsEmpty.hidden = true;

    sorted.forEach((thought) => {
      const card = document.createElement('article');
      card.className = 'thought-card';
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute(
        'aria-label',
        `Read full note${thought.title ? `: ${thought.title}` : ''}`
      );

      const header = document.createElement('div');
      header.className = 'thought-header';

      const timeEl = document.createElement('time');
      timeEl.className = 'thought-date';
      timeEl.dateTime = thought.createdAt;
      timeEl.textContent = formatDate(thought.createdAt);

      header.appendChild(timeEl);
      card.appendChild(header);

      if (thought.title) {
        const titleEl = document.createElement('h3');
        titleEl.className = 'thought-title';
        titleEl.textContent = thought.title;
        card.appendChild(titleEl);
      }

      const excerptEl = document.createElement('p');
      excerptEl.className = 'thought-excerpt';
      appendFormattedInlineText(excerptEl, buildThoughtExcerpt(thought.body));
      card.appendChild(excerptEl);

      const footer = document.createElement('div');
      footer.className = 'thought-card-footer';

      const readMore = document.createElement('span');
      readMore.className = 'thought-read-more';
      readMore.innerHTML =
        '<span>Read full note</span><span class="thought-read-arrow" aria-hidden="true">&rarr;</span>';
      footer.appendChild(readMore);
      card.appendChild(footer);

      const handleOpenReader = () => openThoughtDetail(thought.id);
      card.addEventListener('click', handleOpenReader);
      card.addEventListener('keydown', (event) => {
        if (event.target !== card) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          handleOpenReader();
        }
      });

      dom.thoughtsFeed.appendChild(card);
    });
  }

  function openThoughtDetail(thoughtId) {
    const thought = state.thoughts.find((t) => t.id === thoughtId);
    if (!thought || !dom.thoughtDetailModal) return;

    dom.thoughtDetailDate.dateTime = thought.createdAt;
    dom.thoughtDetailDate.textContent = formatDate(thought.createdAt);

    if (thought.title) {
      dom.thoughtDetailTitle.textContent = thought.title;
      dom.thoughtDetailTitle.hidden = false;
    } else {
      dom.thoughtDetailTitle.textContent = '';
      dom.thoughtDetailTitle.hidden = true;
    }

    renderParagraphs(dom.thoughtDetailBody, thought.body, '');

    const closeBtn = dom.thoughtDetailModal.querySelector('[data-close-modal]');
    openModal(dom.thoughtDetailModal, closeBtn);
  }

  /* ------------------------------------------------------------------------
     Event Listeners & Initialization
  ------------------------------------------------------------------------ */
  function bindEvents() {
    // Tab switching
    dom.navTabs.forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    if (dom.brandHomeLink) {
      dom.brandHomeLink.addEventListener('click', (event) => {
        event.preventDefault();
        switchTab('about');
      });
    }

    window.addEventListener('hashchange', () => {
      switchTab(readTabFromHash(), false);
    });

    // Repack physical wooden shelves or Cover Shelf rows cleanly on viewport resize
    window.addEventListener('resize', () => {
      hideSpineTooltip();
      if (state.activeTab === 'reading' && (state.viewMode === 'shelf' || state.viewMode === 'recap')) {
        if (state.resizeTimer) window.clearTimeout(state.resizeTimer);
        state.resizeTimer = window.setTimeout(() => renderBookshelf(), 120);
      }
    });

    window.addEventListener('scroll', hideSpineTooltip, { passive: true });

    // Spine Shelf / Cover Shelf / Grid toggle
    dom.viewToggleButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.dataset.view;
        const nextView = raw === 'grid' || raw === 'recap' ? raw : 'shelf';
        if (state.viewMode !== nextView) {
          state.viewMode = nextView;
          saveViewMode();
          renderBookshelf();
        }
      });
    });

    // Cover Shelf / Recap Year & Month controls
    dom.recapModeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.recapMode === 'month' ? 'month' : 'year';
        if (state.recapMode !== nextMode) {
          state.recapMode = nextMode;
          if (nextMode === 'month') {
            const years = getAvailableRecapYears();
            if (!state.recapYear || state.recapYear === 'all') {
              state.recapYear = years[0] || String(new Date().getFullYear());
            }
            state.recapMonth = getLatestMonthForYear(state.recapYear);
          }
          renderRecapView();
        }
      });
    });

    if (dom.recapYearSelect) {
      dom.recapYearSelect.addEventListener('change', (event) => {
        state.recapYear = event.target.value;
        if (state.recapMode === 'month') {
          state.recapMonth = getLatestMonthForYear(state.recapYear);
        }
        renderRecapView();
      });
    }

    if (dom.recapMonthSelect) {
      dom.recapMonthSelect.addEventListener('change', (event) => {
        state.recapMonth = event.target.value;
        renderRecapView();
      });
    }

    // Bookshelf filters & search
    dom.filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.bookFilter = btn.dataset.filter;
        renderBookshelf();
      });
    });

    if (dom.bookshelfSearchInput) {
      dom.bookshelfSearchInput.addEventListener('input', (event) => {
        state.bookSearch = event.target.value;
        renderBookshelf();
      });
    }

    // Close modals via close button or backdrop click
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.closeModal);
        if (target) closeModal(target);
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop) {
          closeModal(backdrop);
        }
      });
    });

    // Escape key closes open modal
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeTopmostModal();
      }
    });
  }

  function init() {
    if (dom.footerYear) {
      dom.footerYear.textContent = String(new Date().getFullYear());
    }
    loadCoverColorCache();
    loadPublishedContent();
    bindEvents();
    renderBookshelf();
    renderThoughts();
    switchTab(readTabFromHash(), false);
  }

  init();
})();
