# Personal Profile & Reading Archive

A calm, minimalist, single-page personal website built with pure HTML, CSS, and vanilla JavaScript—designed for free static hosting on **GitHub Pages** with zero build tools or backend setup.

## Files Included

- `index.html` — Page structure and your personal profile content (look for `<!-- EDIT HERE -->` comments).
- `styles.css` — Warm cream, sage green, soft sky blue, and editorial typography styling.
- `books-data.js` — Your published reading list shown in **What I Read** (Spine Shelf, Cover Shelf, and Grid).
- `thoughts-data.js` — Your published essays and notes shown in **What's on My Mind** (look for `// ADD NEW THOUGHT HERE`).
- `script.js` — Interactive read-only bookshelf views, search, filters, and click-to-read detail modals.
- `README.md` — These setup and publishing instructions.

---

## Adding New Essays ("What's on My Mind")

1. Open `thoughts-data.js` directly in GitHub's web editor (or any plain-text editor).
2. Find `// ADD NEW THOUGHT HERE` near the top of the file.
3. Paste a new entry into `window.PUBLISHED_THOUGHTS` with `id`, `title`, `createdAt`, and `body` (wrap words in `*asterisks*` for italics).
4. Commit the change to `main` — GitHub Pages automatically publishes it for all visitors on every device within ~1 minute.

---

## Updating Your Profile or Bookshelf

- **Profile & Publications:** Open `index.html` and search for `<!-- EDIT HERE` to add a bio, profile photo, or publication details.
- **Books:** Open `books-data.js` to add or update books in `window.GOODREADS_BOOKS`.

