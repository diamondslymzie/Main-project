# ✂️ Salon Finder — Mapbox + GitHub Edition

Zero build step. Pure HTML/CSS/JS. Deployed free on GitHub Pages in minutes.

**Live data** from OpenStreetMap (Overpass API) · **Maps** from Mapbox GL JS · **No npm, no Node, no backend.**

---

## Project structure

```
salon-finder/
├── index.html              ← Entry point, loads everything
├── css/
│   └── style.css           ← Full design system
├── js/
│   ├── config.js           ← 👈 PASTE YOUR TOKEN HERE
│   ├── overpass.js         ← Salon data from OpenStreetMap
│   ├── map.js              ← Mapbox GL JS map + markers
│   ├── detail.js           ← Salon detail bottom sheet
│   ├── favorites.js        ← localStorage saved salons
│   └── app.js              ← Main controller
└── .github/
    └── workflows/
        └── deploy.yml      ← Auto-deploy to GitHub Pages
```

---

## Setup guide

### Step 1 — Get your free Mapbox token

1. Go to **[account.mapbox.com](https://account.mapbox.com)** in Safari
2. Tap **Sign up** — no credit card needed
3. Check your email and confirm your account
4. After logging in, go to **Access tokens** (top of the page)
5. Copy the **Default public token** — it starts with `pk.eyJ1...`
6. Paste it somewhere safe (Notes app) for now

> Mapbox free tier: **50,000 map loads/month** — more than enough.
> Salon data comes from OpenStreetMap which is completely free, no account needed.

---

### Step 2 — Create a GitHub account (if needed)

1. Go to **[github.com](https://github.com)** in Safari
2. Tap **Sign up** → enter email, create password, choose username
3. Verify your email

---

### Step 3 — Create a new repository

1. After logging in to GitHub, tap the **+** icon (top right) → **New repository**
2. Fill in:
   - **Repository name:** `salon-finder`
   - **Visibility:** Public *(required for free GitHub Pages)*
   - ✅ Check **Add a README file**
3. Tap **Create repository**

---

### Step 4 — Upload the project files

1. Download the `salon-finder-gh.zip` file from this chat
2. On your iPhone, open the **Files** app and find the zip
3. Tap and hold it → **Uncompress** (iOS unzips it in place)
4. Go back to your GitHub repository in Safari
5. Tap **Add file** → **Upload files**
6. Tap **Choose files** → navigate to the unzipped folder
7. Select **all files and folders** inside it:
   - `index.html`
   - `css/` folder
   - `js/` folder
   - `.github/` folder
   - `.gitignore`
8. Tap **Commit changes**

> **Tip:** GitHub's mobile uploader may not support folders well. If it doesn't, use the alternative method below.

**Alternative — upload file by file:**
For each folder, tap **Add file → Create new file** and type the path like `css/style.css`, then paste the file contents.

---

### Step 5 — Add your Mapbox token to the config file

1. In your GitHub repository, tap on **`js/`** → tap **`config.js`**
2. Tap the **pencil ✏️** icon (Edit file)
3. Find this line:
   ```
   MAPBOX_TOKEN: 'YOUR_MAPBOX_TOKEN_HERE',
   ```
4. Replace `YOUR_MAPBOX_TOKEN_HERE` with your actual token from Step 1:
   ```
   MAPBOX_TOKEN: 'pk.eyJ1IjoieW91cnVzZXJuYW1lIiwiYSI6Ii4uLiJ9.XXXX',
   ```
5. Scroll down, tap **Commit changes** → **Commit changes** again

---

### Step 6 — Enable GitHub Pages

1. In your repository, tap **Settings** (gear icon in the top navigation)
2. Scroll down to **Pages** in the left sidebar
3. Under **Source**, select **GitHub Actions**
4. That's it — no other settings needed

---

### Step 7 — Wait for deployment (2–3 minutes)

1. Go back to your repository main page
2. Tap the **Actions** tab
3. You'll see a workflow called **Deploy to GitHub Pages** running
4. Wait for the ✅ green checkmark
5. Go back to **Settings → Pages** — your live URL will be shown there

It looks like:
```
https://diamondslymzie.github.io/salon-finder/
```

---

### Step 8 — Open the app and test it

1. Open the URL in Safari on your iPhone
2. Tap **Allow** when it asks for location permission
3. The map loads with gold pins for nearby salons
4. Try the quick chips: Hair, Nails, Barber, Spa
5. Adjust the distance filter (1km / 5km / 10km / 20km)

---

### Step 9 — Add to your Home Screen

To make it feel like a native app:

1. With the app open in Safari, tap the **Share** button (box with arrow)
2. Scroll down and tap **Add to Home Screen**
3. Name it **Salon Finder**
4. Tap **Add**

It appears on your Home Screen as a full-screen app with no browser chrome.

---

## Making changes later

Any time you edit a file in GitHub (via the pencil icon), the site automatically redeploys in about 1–2 minutes.

To update your Mapbox token: edit `js/config.js` → change the token → commit.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Blank white page | Check `js/config.js` has your real token (not `YOUR_MAPBOX_TOKEN_HERE`) |
| Map loads but no salons | Overpass API may be slow — tap **Go** again, or try a 10km filter |
| "Location denied" | iOS: Settings → Privacy → Location Services → Safari → While Using |
| GitHub Pages not showing | Settings → Pages → Source must be set to **GitHub Actions** |
| Workflow fails | Check the Actions tab for error details — usually a YAML indent issue |
| App works locally but not on Pages | Make sure ALL files uploaded including the `.github/workflows/` folder |

---

## What's free forever

| Service | Free tier |
|---|---|
| GitHub Pages | Unlimited for public repos |
| Mapbox GL JS | 50,000 map loads / month |
| Mapbox Geocoding | 100,000 requests / month |
| Overpass / OpenStreetMap | Unlimited — no account |

---

## Connecting to Spark (your booking app)

In `js/detail.js`, find the `detail-actions` section and add a Book button:

```html
<a href="https://YOUR-SPARK-URL.replit.app/book?name=${encodeURIComponent(salon.name)}"
   target="_blank" class="btn-primary">
  📅 Book Appointment
</a>
```

This connects Salon Finder (discovery) directly into Spark (booking).
