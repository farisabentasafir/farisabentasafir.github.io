# Personal Profile & Reading Archive

A calm, minimalist, single-page personal website built with pure HTML, CSS, and vanilla JavaScript—designed for free static hosting on **GitHub Pages** with zero build tools or backend setup.

## Files Included

- `index.html` — Page structure and your personal profile content (look for `<!-- EDIT HERE -->` comments).
- `styles.css` — Warm cream, sage green, soft sky blue, and editorial typography styling.
- `script.js` — Interactive bookshelf, thoughts feed, browser `localStorage` saving, and JSON export/import sync.
- `README.md` — These setup instructions.

---

## Step 1: Customize Your Personal Details

1. Open `index.html` in any plain-text editor (like Notepad, TextEdit in plain-text mode, VS Code, or directly in GitHub's web editor).
2. Search for `<!-- EDIT HERE` (there are comments marking every spot meant for you).
3. Replace the placeholders with your own:
   - Browser tab `<title>` and header name
   - Hero name and short 2–3 line bio
   - **Optional profile photo:** Place a photo (for example `profile.jpg`) in the same folder as `index.html`, then uncomment the `<img src="profile.jpg" ...>` line inside `.avatar-frame` and remove the `.avatar-placeholder` block.
   - Education (degree, university, and years)
   - Location, interests, and links (Goodreads, Substack, Email)
   - Footer name

---

## Step 2: Upload to GitHub & Enable GitHub Pages (No Terminal Needed)

1. Sign in to [GitHub](https://github.com) (or create a free account).
2. Click the **+** button in the top-right corner and choose **New repository**.
3. Name your repository:
   - For a personal root URL (`https://yourusername.github.io`), name it **`yourusername.github.io`** (replacing `yourusername` with your exact GitHub username).
   - Or choose any name (e.g., `personal-site`), which will publish at `https://yourusername.github.io/personal-site/`.
4. Set the repository to **Public** and click **Create repository**.
5. On the new repository page, click **uploading an existing file**.
6. Drag and drop `index.html`, `styles.css`, `script.js`, and `README.md` (plus your optional `profile.jpg` if you added one) into the upload box.
7. Scroll down and click **Commit changes**.
8. Open your repository's **Settings** tab → click **Pages** in the left sidebar.
9. Under **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** select **`main`** and folder **`/ (root)`**, then click **Save**.
10. Wait 1–2 minutes and refresh the Pages settings page—GitHub will show your live website URL at the top.

---

## Step 3: Back Up & Sync Between PC and Phone

Because this site runs statically without a server, books you add and thoughts you write are stored locally in your browser's `localStorage`.

- **To back up or move data to another device:** Click **Export JSON** in the footer. A dated `.json` backup file will download.
- **To load your data on another device (like your phone):** Send that `.json` file to your other device, open your website, click **Import JSON** in the footer, and choose **Merge** (to combine entries) or **Replace All** (to match the backup exactly).
