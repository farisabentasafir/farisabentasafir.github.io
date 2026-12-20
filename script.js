/* ==========================================================================
   Personal Archive & Reading Blog — Application Script
   Pure vanilla JavaScript with:
   - Spine Shelf (physical wooden bookcase with upright spines)
   - Cover Shelf (yearly & monthly recap with floating bracketed shelves)
   - Grid View (classic cover grid)
   - localStorage persistence & JSON backup/sync
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Constants & Storage Keys
  ------------------------------------------------------------------------ */
  const STORAGE_KEYS = {
    BOOKS: 'personalArchive.books.v1',
    THOUGHTS: 'personalArchive.thoughts.v1',
    SEED_VERSION: 'personalArchive.seedVersion',
    VIEW_MODE: 'personalArchive.booksViewMode',
  };

  const COVER_TONES = ['sage', 'sky', 'eucalyptus', 'slate', 'linen', 'clay'];

  const SPINE_PRESETS = [
    '#6B846B', // Sage Green
    '#7FA6C2', // Soft Sky Blue
    '#B8735B', // Muted Terracotta
    '#E9DFCE', // Warm Cream
    '#2E4057', // Deep Navy
    '#4E3B31', // Warm Espresso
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

  const CURRENT_SEED_VERSION =
    typeof window.GOODREADS_SEED_VERSION === 'string' && window.GOODREADS_SEED_VERSION
      ? window.GOODREADS_SEED_VERSION
      : 'default-v3';

  const DEFAULT_BOOKS = Array.isArray(window.GOODREADS_BOOKS)
    ? window.GOODREADS_BOOKS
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
    selectedBookId: null,
    pendingImport: null,
    toastTimer: null,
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
    openAddBookBtn: document.getElementById('open-add-book-btn'),
    emptyAddBookBtn: document.getElementById('empty-add-book-btn'),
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

    // Book Form Modal
    bookFormModal: document.getElementById('book-form-modal'),
    bookFormTitle: document.getElementById('book-form-title'),
    bookForm: document.getElementById('book-form'),
    bookIdInput: document.getElementById('book-id-input'),
    bookTitleInput: document.getElementById('book-title-input'),
    bookAuthorInput: document.getElementById('book-author-input'),
    bookDateFinishedInput: document.getElementById('book-date-finished-input'),
    bookCoverInput: document.getElementById('book-cover-input'),
    bookSpineImageInput: document.getElementById('book-spine-image-input'),
    bookPagesInput: document.getElementById('book-pages-input'),
    bookHeightInput: document.getElementById('book-height-input'),
    bookSpineColorInput: document.getElementById('book-spine-color-input'),
    bookCustomColorInput: document.getElementById('book-custom-color-input'),
    colorSwatches: Array.from(document.querySelectorAll('.color-swatch')),
    colorCustomWrap: document.querySelector('.color-custom-wrap'),
    bookRatingInput: document.getElementById('book-rating-input'),
    bookNoteInput: document.getElementById('book-note-input'),
    bookFormError: document.getElementById('book-form-error'),
    bookSubmitBtn: document.getElementById('book-submit-btn'),
    starPicker: document.getElementById('star-picker'),
    starButtons: Array.from(document.querySelectorAll('.star-btn')),
    starClearBtn: document.getElementById('star-clear-btn'),

    // Book Detail Modal
    bookDetailModal: document.getElementById('book-detail-modal'),
    detailCoverSlot: document.getElementById('detail-cover-slot'),
    detailBadges: document.getElementById('detail-badges'),
    detailBookTitle: document.getElementById('detail-book-title'),
    detailBookAuthor: document.getElementById('detail-book-author'),
    detailBookRating: document.getElementById('detail-book-rating'),
    detailBookDate: document.getElementById('detail-book-date'),
    detailBookNote: document.getElementById('detail-book-note'),
    detailActionsDefault: document.getElementById('detail-actions-default'),
    detailEditBtn: document.getElementById('detail-edit-btn'),
    detailDeleteTrigger: document.getElementById('detail-delete-trigger'),
    detailDeleteConfirm: document.getElementById('detail-delete-confirm'),
    detailDeleteCancel: document.getElementById('detail-delete-cancel'),
    detailDeleteConfirmBtn: document.getElementById('detail-delete-confirm-btn'),

    // Thoughts
    thoughtsFeed: document.getElementById('thoughts-feed'),
    thoughtsEmpty: document.getElementById('thoughts-empty'),
    openAddThoughtBtn: document.getElementById('open-add-thought-btn'),
    emptyAddThoughtBtn: document.getElementById('empty-add-thought-btn'),

    // Thought Form Modal
    thoughtFormModal: document.getElementById('thought-form-modal'),
    thoughtFormTitle: document.getElementById('thought-form-title'),
    thoughtDatePreview: document.getElementById('thought-date-preview'),
    thoughtForm: document.getElementById('thought-form'),
    thoughtIdInput: document.getElementById('thought-id-input'),
    thoughtTitleInput: document.getElementById('thought-title-input'),
    thoughtBodyInput: document.getElementById('thought-body-input'),
    thoughtFormError: document.getElementById('thought-form-error'),
    thoughtSubmitBtn: document.getElementById('thought-submit-btn'),

    // Footer & Backup / Sync
    footerYear: document.getElementById('footer-year'),
    exportJsonBtn: document.getElementById('export-json-btn'),
    importJsonBtn: document.getElementById('import-json-btn'),
    importFileInput: document.getElementById('import-file-input'),
    importConfirmModal: document.getElementById('import-confirm-modal'),
    importSummaryText: document.getElementById('import-summary-text'),
    importMergeBtn: document.getElementById('import-merge-btn'),
    importReplaceBtn: document.getElementById('import-replace-btn'),

    // Toast
    toast: document.getElementById('toast'),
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

  function getSpineWidth(book, isCompact) {
    const pages = Number(book.pages) || 0;
    let width;
    if (pages > 0) {
      const clamped = Math.max(90, Math.min(600, pages));
      width = Math.round(28 + ((clamped - 90) / (600 - 90)) * 20);
    } else {
      width = 30 + (stableHash(`${book.title}:w`) % 11);
    }
    if (isCompact) {
      return Math.max(28, Math.min(42, Math.round(width * 0.9)));
    }
    return width;
  }

  function getSpineHeight(book, isCompact) {
    const explicit = Number(book.spineHeight) || 0;
    let height;
    if (explicit >= 160 && explicit <= 220) {
      height = Math.round(explicit);
    } else {
      height = 166 + (stableHash(`${book.title}:h`) % 35);
      const pages = Number(book.pages) || 0;
      if (pages >= 400) height = Math.min(204, height + 5);
    }
    if (isCompact) {
      return Math.max(165, Math.min(200, Math.round(height * 0.96)));
    }
    return Math.max(165, Math.min(205, height));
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

  function showToast(message) {
    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
    }
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    state.toastTimer = window.setTimeout(() => {
      dom.toast.hidden = true;
    }, 3000);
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
      p.textContent = trimmedChunk;
      container.appendChild(p);
    });
  }

  /* ------------------------------------------------------------------------
     Storage Layer (with seamless migration for spine & dateFinished fields)
  ------------------------------------------------------------------------ */
  function loadStateFromStorage() {
    try {
      const savedView = window.localStorage.getItem(STORAGE_KEYS.VIEW_MODE);
      if (savedView === 'shelf' || savedView === 'recap' || savedView === 'grid') {
        state.viewMode = savedView;
      }
    } catch (_err) {
      state.viewMode = 'shelf';
    }

    try {
      const savedBooks = window.localStorage.getItem(STORAGE_KEYS.BOOKS);
      const savedSeedVersion = window.localStorage.getItem(STORAGE_KEYS.SEED_VERSION);

      if (savedBooks === null) {
        state.books = DEFAULT_BOOKS.map(normalizeBook);
        saveBooks();
        window.localStorage.setItem(STORAGE_KEYS.SEED_VERSION, CURRENT_SEED_VERSION);
      } else {
        const parsedBooks = JSON.parse(savedBooks);
        const existingBooks = Array.isArray(parsedBooks)
          ? parsedBooks.map(normalizeBook)
          : [];

        if (savedSeedVersion !== CURRENT_SEED_VERSION && DEFAULT_BOOKS.length > 0) {
          const defaultMap = new Map(
            DEFAULT_BOOKS.map(normalizeBook).map((book) => [book.id, book])
          );
          const mergedMap = new Map(defaultMap);

          existingBooks
            .filter((book) => !book.isExample)
            .forEach((existing) => {
              const seedMatch = defaultMap.get(existing.id);
              if (seedMatch) {
                mergedMap.set(existing.id, {
                  ...seedMatch,
                  ...existing,
                  pages: existing.pages || seedMatch.pages,
                  dateFinished: existing.dateFinished || seedMatch.dateFinished,
                  spineColor: existing.hasCustomSpineColor
                    ? existing.spineColor
                    : seedMatch.spineColor,
                  spineHeight: existing.spineHeight || seedMatch.spineHeight,
                });
              } else {
                mergedMap.set(existing.id, existing);
              }
            });

          state.books = Array.from(mergedMap.values());
          saveBooks();
          window.localStorage.setItem(STORAGE_KEYS.SEED_VERSION, CURRENT_SEED_VERSION);
        } else {
          state.books = existingBooks;
        }
      }
    } catch (_err) {
      state.books = DEFAULT_BOOKS.map(normalizeBook);
    }

    try {
      const savedThoughts = window.localStorage.getItem(STORAGE_KEYS.THOUGHTS);
      if (savedThoughts === null) {
        state.thoughts = [];
      } else {
        const parsedThoughts = JSON.parse(savedThoughts);
        state.thoughts = Array.isArray(parsedThoughts)
          ? parsedThoughts.map(normalizeThought)
          : [];
      }
    } catch (_err) {
      state.thoughts = [];
    }
  }

  function saveBooks() {
    try {
      window.localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(state.books));
    } catch (_err) {
      showToast('Could not save to browser storage. Try exporting a JSON backup.');
    }
  }

  function saveThoughts() {
    try {
      window.localStorage.setItem(STORAGE_KEYS.THOUGHTS, JSON.stringify(state.thoughts));
    } catch (_err) {
      showToast('Could not save to browser storage. Try exporting a JSON backup.');
    }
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
    btn.className = `book-spine${book.status === 'Currently Reading' ? ' is-reading' : ''}`;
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
    const bgColor = sanitizeHexColor(book.spineColor, book.title);
    const inkColor = getSpineInkColor(bgColor);
    surface.style.setProperty('--spine-bg', bgColor);
    surface.style.setProperty('--spine-ink', inkColor);
    surface.style.backgroundColor = bgColor;
    surface.style.color = inkColor;

    const titleSize = width <= 29 ? '0.7rem' : width >= 40 ? '0.84rem' : '0.76rem';
    surface.style.setProperty('--spine-title-size', titleSize);

    if (book.spineImageUrl) {
      surface.classList.add('has-spine-image');
      surface.style.backgroundImage = `url("${book.spineImageUrl.replace(/"/g, '%22')}")`;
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

    // 3 covers per floating shelf on desktop/tablet, 2 per row on smaller mobile screens
    const perRow = window.innerWidth <= 600 ? 2 : 3;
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
     Book Add / Edit / Detail / Delete Flows
  ------------------------------------------------------------------------ */
  function setStarPickerValue(value) {
    const rating = Math.max(0, Math.min(5, Number(value) || 0));
    dom.bookRatingInput.value = String(rating);
    const wholeHighlight = Math.floor(rating);
    dom.starButtons.forEach((btn) => {
      const starVal = Number(btn.dataset.star);
      const isActive = starVal <= wholeHighlight;
      btn.classList.toggle('is-active', isActive);
      btn.classList.remove('is-hovered');
      btn.setAttribute('aria-pressed', String(starVal === rating));
    });
  }

  function setSpineColorPickerValue(hexValue) {
    const normalized = sanitizeHexColor(hexValue, 'default');
    dom.bookSpineColorInput.value = normalized;
    if (dom.bookCustomColorInput) {
      dom.bookCustomColorInput.value = normalized;
    }

    let matchedPreset = false;
    dom.colorSwatches.forEach((swatch) => {
      const isMatch = swatch.dataset.color.toUpperCase() === normalized;
      swatch.classList.toggle('is-selected', isMatch);
      swatch.setAttribute('aria-pressed', String(isMatch));
      if (isMatch) matchedPreset = true;
    });

    if (dom.colorCustomWrap) {
      dom.colorCustomWrap.classList.toggle('is-selected', !matchedPreset);
    }
  }

  function openBookForm(bookToEdit = null) {
    dom.bookFormError.hidden = true;
    dom.bookFormError.textContent = '';

    if (bookToEdit) {
      dom.bookFormTitle.textContent = 'Edit Book';
      dom.bookSubmitBtn.textContent = 'Save Changes';
      dom.bookIdInput.value = bookToEdit.id;
      dom.bookTitleInput.value = bookToEdit.title;
      dom.bookAuthorInput.value = bookToEdit.author;
      dom.bookDateFinishedInput.value = bookToEdit.dateFinished || '';
      dom.bookCoverInput.value = bookToEdit.coverUrl || '';
      dom.bookSpineImageInput.value = bookToEdit.spineImageUrl || '';
      dom.bookPagesInput.value = bookToEdit.pages ? String(bookToEdit.pages) : '';
      dom.bookNoteInput.value = bookToEdit.note || '';

      const heightOptions = ['0', '166', '184', '202'];
      const heightStr = String(bookToEdit.spineHeight || 0);
      dom.bookHeightInput.value = heightOptions.includes(heightStr) ? heightStr : '0';

      const statusRadio = dom.bookForm.querySelector(
        `input[name="bookStatus"][value="${bookToEdit.status}"]`
      );
      if (statusRadio) statusRadio.checked = true;
      setStarPickerValue(bookToEdit.rating || 0);
      setSpineColorPickerValue(bookToEdit.spineColor || '#6B846B');
    } else {
      dom.bookFormTitle.textContent = 'Add a Book';
      dom.bookSubmitBtn.textContent = 'Save to Shelf';
      dom.bookForm.reset();
      dom.bookIdInput.value = '';
      dom.bookDateFinishedInput.value = '';
      dom.bookHeightInput.value = '0';
      setStarPickerValue(0);
      setSpineColorPickerValue(
        SPINE_PRESETS[state.books.length % SPINE_PRESETS.length]
      );
    }

    openModal(dom.bookFormModal, dom.bookTitleInput);
  }

  function handleBookFormSubmit(event) {
    event.preventDefault();
    const title = dom.bookTitleInput.value.trim();
    const author = dom.bookAuthorInput.value.trim();
    const rawCover = dom.bookCoverInput.value.trim();
    const coverUrl = sanitizeImageUrl(rawCover);
    const rawSpineImage = dom.bookSpineImageInput.value.trim();
    const spineImageUrl = sanitizeImageUrl(rawSpineImage);
    const statusInput = dom.bookForm.querySelector('input[name="bookStatus"]:checked');
    const status = statusInput ? statusInput.value : 'Currently Reading';
    const rating = Number(dom.bookRatingInput.value) || 0;
    const dateFinished = sanitizeDateFinished(dom.bookDateFinishedInput.value);
    const pagesVal = Number(dom.bookPagesInput.value);
    const pages =
      Number.isFinite(pagesVal) && pagesVal > 0 ? Math.min(3000, Math.round(pagesVal)) : 0;
    const heightVal = Number(dom.bookHeightInput.value) || 0;
    const spineColor = sanitizeHexColor(dom.bookSpineColorInput.value, title);
    const note = dom.bookNoteInput.value.trim();
    const existingId = dom.bookIdInput.value.trim();

    if (!title || !author) {
      dom.bookFormError.textContent = 'Please enter both a book title and an author.';
      dom.bookFormError.hidden = false;
      return;
    }

    if (rawCover && !coverUrl) {
      dom.bookFormError.textContent =
        'Please use a valid cover image link starting with https:// or leave it blank.';
      dom.bookFormError.hidden = false;
      return;
    }

    if (rawSpineImage && !spineImageUrl) {
      dom.bookFormError.textContent =
        'Please use a valid spine image link starting with https:// or leave it blank.';
      dom.bookFormError.hidden = false;
      return;
    }

    if (existingId) {
      const idx = state.books.findIndex((b) => b.id === existingId);
      if (idx !== -1) {
        const prev = state.books[idx];
        state.books[idx] = {
          ...prev,
          title,
          author,
          coverUrl,
          spineImageUrl,
          status,
          rating,
          pages,
          dateFinished,
          spineColor,
          hasCustomSpineColor: true,
          spineHeight: heightVal || prev.spineHeight || 0,
          note,
          isExample: false,
        };
      }
      saveBooks();
      renderBookshelf();
      closeModal(dom.bookFormModal);
      showToast('Book updated.');
    } else {
      const nowIso = new Date().toISOString();
      const newBook = {
        id: createId('book'),
        title,
        author,
        coverUrl,
        spineImageUrl,
        status,
        rating,
        pages,
        dateFinished,
        spineColor,
        hasCustomSpineColor: true,
        spineHeight: heightVal,
        note,
        tone: pickCoverTone(title),
        isExample: false,
        createdAt: nowIso,
      };
      state.books.unshift(newBook);
      saveBooks();
      renderBookshelf();
      closeModal(dom.bookFormModal);
      showToast('Added to your bookshelf.');
    }
  }

  function openBookDetail(bookId) {
    const book = state.books.find((b) => b.id === bookId);
    if (!book) return;

    state.selectedBookId = book.id;
    dom.detailCoverSlot.innerHTML = '';
    dom.detailCoverSlot.appendChild(buildCoverElement(book));

    dom.detailBadges.innerHTML = '';
    dom.detailBadges.appendChild(buildStatusBadge(book.status));
    if (book.isExample) {
      const ex = document.createElement('span');
      ex.className = 'example-badge';
      ex.textContent = 'Example Entry';
      dom.detailBadges.appendChild(ex);
    }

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

    dom.detailActionsDefault.hidden = false;
    dom.detailDeleteConfirm.hidden = true;

    openModal(dom.bookDetailModal, dom.detailEditBtn);
  }

  function deleteBook(bookId) {
    state.books = state.books.filter((b) => b.id !== bookId);
    state.selectedBookId = null;
    saveBooks();
    renderBookshelf();
    closeModal(dom.bookDetailModal);
    showToast('Book removed from shelf.');
  }

  /* ------------------------------------------------------------------------
     Thoughts Rendering & CRUD ("What's on My Mind")
  ------------------------------------------------------------------------ */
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

      const header = document.createElement('div');
      header.className = 'thought-header';

      const timeEl = document.createElement('time');
      timeEl.className = 'thought-date';
      timeEl.dateTime = thought.createdAt;
      timeEl.textContent = formatDate(thought.createdAt);

      const actions = document.createElement('div');
      actions.className = 'thought-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'thought-action-btn';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => openThoughtForm(thought));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'thought-action-btn is-danger';
      deleteBtn.textContent = 'Delete';

      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);
      header.appendChild(timeEl);
      header.appendChild(actions);
      card.appendChild(header);

      if (thought.title) {
        const titleEl = document.createElement('h3');
        titleEl.className = 'thought-title';
        titleEl.textContent = thought.title;
        card.appendChild(titleEl);
      }

      const bodyEl = document.createElement('div');
      bodyEl.className = 'thought-body';
      renderParagraphs(bodyEl, thought.body, '');
      card.appendChild(bodyEl);

      const confirmBar = document.createElement('div');
      confirmBar.className = 'thought-delete-bar';
      confirmBar.hidden = true;

      const confirmText = document.createElement('p');
      confirmText.className = 'inline-confirm-text';
      confirmText.textContent = 'Delete this thought permanently?';

      const confirmBtns = document.createElement('div');
      confirmBtns.className = 'inline-confirm-btns';

      const cancelDeleteBtn = document.createElement('button');
      cancelDeleteBtn.type = 'button';
      cancelDeleteBtn.className = 'btn btn-secondary btn-sm';
      cancelDeleteBtn.textContent = 'Keep';
      cancelDeleteBtn.addEventListener('click', () => {
        confirmBar.hidden = true;
      });

      const confirmDeleteBtn = document.createElement('button');
      confirmDeleteBtn.type = 'button';
      confirmDeleteBtn.className = 'btn btn-danger btn-sm';
      confirmDeleteBtn.textContent = 'Yes, Delete';
      confirmDeleteBtn.addEventListener('click', () => deleteThought(thought.id));

      confirmBtns.appendChild(cancelDeleteBtn);
      confirmBtns.appendChild(confirmDeleteBtn);
      confirmBar.appendChild(confirmText);
      confirmBar.appendChild(confirmBtns);
      card.appendChild(confirmBar);

      deleteBtn.addEventListener('click', () => {
        confirmBar.hidden = !confirmBar.hidden;
      });

      dom.thoughtsFeed.appendChild(card);
    });
  }

  function openThoughtForm(thoughtToEdit = null) {
    dom.thoughtFormError.hidden = true;
    dom.thoughtFormError.textContent = '';

    if (thoughtToEdit) {
      dom.thoughtFormTitle.textContent = 'Edit Thought';
      dom.thoughtSubmitBtn.textContent = 'Save Changes';
      dom.thoughtDatePreview.textContent = formatDate(thoughtToEdit.createdAt);
      dom.thoughtIdInput.value = thoughtToEdit.id;
      dom.thoughtTitleInput.value = thoughtToEdit.title || '';
      dom.thoughtBodyInput.value = thoughtToEdit.body || '';
    } else {
      dom.thoughtFormTitle.textContent = 'Write a Thought';
      dom.thoughtSubmitBtn.textContent = 'Publish Note';
      dom.thoughtDatePreview.textContent = formatDate(new Date().toISOString());
      dom.thoughtForm.reset();
      dom.thoughtIdInput.value = '';
    }

    openModal(dom.thoughtFormModal, dom.thoughtBodyInput);
  }

  function handleThoughtFormSubmit(event) {
    event.preventDefault();
    const title = dom.thoughtTitleInput.value.trim();
    const body = dom.thoughtBodyInput.value.trim();
    const existingId = dom.thoughtIdInput.value.trim();

    if (!body) {
      dom.thoughtFormError.textContent = 'Please write a few words before publishing.';
      dom.thoughtFormError.hidden = false;
      dom.thoughtBodyInput.focus();
      return;
    }

    if (existingId) {
      const idx = state.thoughts.findIndex((t) => t.id === existingId);
      if (idx !== -1) {
        state.thoughts[idx] = {
          ...state.thoughts[idx],
          title,
          body,
        };
      }
      saveThoughts();
      renderThoughts();
      closeModal(dom.thoughtFormModal);
      showToast('Note updated.');
    } else {
      const newThought = {
        id: createId('thought'),
        title,
        body,
        createdAt: new Date().toISOString(),
      };
      state.thoughts.unshift(newThought);
      saveThoughts();
      renderThoughts();
      closeModal(dom.thoughtFormModal);
      showToast('Note published.');
    }
  }

  function deleteThought(thoughtId) {
    state.thoughts = state.thoughts.filter((t) => t.id !== thoughtId);
    saveThoughts();
    renderThoughts();
    showToast('Note deleted.');
  }

  /* ------------------------------------------------------------------------
     Export & Import JSON (Backup & Cross-Device Sync)
  ------------------------------------------------------------------------ */
  function exportBackupJson() {
    const payload = {
      app: 'personal-archive',
      version: 3,
      exportedAt: new Date().toISOString(),
      books: state.books,
      thoughts: state.thoughts,
    };

    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const today = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `personal-archive-backup-${today}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast('Backup exported as JSON.');
  }

  function handleImportFileSelected(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Invalid structure');
        }

        const hasBooks = Array.isArray(parsed.books);
        const hasThoughts = Array.isArray(parsed.thoughts);
        if (!hasBooks && !hasThoughts) {
          throw new Error('Missing books or thoughts arrays');
        }

        const importedBooks = hasBooks ? parsed.books.map(normalizeBook) : [];
        const importedThoughts = hasThoughts ? parsed.thoughts.map(normalizeThought) : [];

        state.pendingImport = {
          books: importedBooks,
          thoughts: importedThoughts,
        };

        const bookLabel = importedBooks.length === 1 ? 'book' : 'books';
        const thoughtLabel = importedThoughts.length === 1 ? 'thought' : 'thoughts';
        dom.importSummaryText.textContent = `Found ${importedBooks.length} ${bookLabel} and ${importedThoughts.length} ${thoughtLabel} in "${file.name}".`;

        openModal(dom.importConfirmModal, dom.importMergeBtn);
      } catch (_err) {
        showToast('Could not read that file. Please choose a valid backup JSON.');
      }
    };
    reader.onerror = () => {
      showToast('Failed to read the selected file.');
    };
    reader.readAsText(file);
  }

  function applyPendingImport(mode) {
    if (!state.pendingImport) return;
    const { books: incomingBooks, thoughts: incomingThoughts } = state.pendingImport;

    if (mode === 'replace') {
      state.books = incomingBooks;
      state.thoughts = incomingThoughts;
    } else {
      const bookMap = new Map(state.books.map((b) => [b.id, b]));
      incomingBooks.forEach((book) => bookMap.set(book.id, book));
      state.books = Array.from(bookMap.values());

      const thoughtMap = new Map(state.thoughts.map((t) => [t.id, t]));
      incomingThoughts.forEach((thought) => thoughtMap.set(thought.id, thought));
      state.thoughts = Array.from(thoughtMap.values());
    }

    state.pendingImport = null;
    saveBooks();
    saveThoughts();
    renderBookshelf();
    renderThoughts();
    closeModal(dom.importConfirmModal);
    showToast(mode === 'replace' ? 'Backup restored.' : 'Backup merged with your archive.');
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

    // Bookshelf filters, search & add triggers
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

    dom.openAddBookBtn.addEventListener('click', () => openBookForm(null));
    dom.emptyAddBookBtn.addEventListener('click', () => openBookForm(null));
    dom.bookForm.addEventListener('submit', handleBookFormSubmit);

    // Interactive Spine Color swatches + custom color input
    dom.colorSwatches.forEach((swatch) => {
      swatch.addEventListener('click', () => {
        setSpineColorPickerValue(swatch.dataset.color);
      });
    });

    if (dom.bookCustomColorInput) {
      dom.bookCustomColorInput.addEventListener('input', (event) => {
        setSpineColorPickerValue(event.target.value);
      });
    }

    // Interactive star picker
    dom.starButtons.forEach((btn) => {
      const starVal = Number(btn.dataset.star);

      btn.addEventListener('click', () => {
        const current = Number(dom.bookRatingInput.value) || 0;
        setStarPickerValue(current === starVal ? 0 : starVal);
      });

      btn.addEventListener('mouseenter', () => {
        dom.starButtons.forEach((s) => {
          s.classList.toggle('is-hovered', Number(s.dataset.star) <= starVal);
        });
      });
    });

    dom.starPicker.addEventListener('mouseleave', () => {
      dom.starButtons.forEach((s) => s.classList.remove('is-hovered'));
    });

    dom.starClearBtn.addEventListener('click', () => setStarPickerValue(0));

    // Book detail modal actions
    dom.detailEditBtn.addEventListener('click', () => {
      const book = state.books.find((b) => b.id === state.selectedBookId);
      if (!book) return;
      closeModal(dom.bookDetailModal);
      openBookForm(book);
    });

    dom.detailDeleteTrigger.addEventListener('click', () => {
      dom.detailActionsDefault.hidden = true;
      dom.detailDeleteConfirm.hidden = false;
    });

    dom.detailDeleteCancel.addEventListener('click', () => {
      dom.detailDeleteConfirm.hidden = true;
      dom.detailActionsDefault.hidden = false;
    });

    dom.detailDeleteConfirmBtn.addEventListener('click', () => {
      if (state.selectedBookId) {
        deleteBook(state.selectedBookId);
      }
    });

    // Thoughts triggers
    dom.openAddThoughtBtn.addEventListener('click', () => openThoughtForm(null));
    dom.emptyAddThoughtBtn.addEventListener('click', () => openThoughtForm(null));
    dom.thoughtForm.addEventListener('submit', handleThoughtFormSubmit);

    // Export / Import JSON
    dom.exportJsonBtn.addEventListener('click', exportBackupJson);
    dom.importJsonBtn.addEventListener('click', () => dom.importFileInput.click());
    dom.importFileInput.addEventListener('change', handleImportFileSelected);
    dom.importMergeBtn.addEventListener('click', () => applyPendingImport('merge'));
    dom.importReplaceBtn.addEventListener('click', () => applyPendingImport('replace'));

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
    loadStateFromStorage();
    bindEvents();
    renderBookshelf();
    renderThoughts();
    switchTab(readTabFromHash(), false);
  }

  init();
})();
