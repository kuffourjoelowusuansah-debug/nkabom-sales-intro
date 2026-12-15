# Nkabom Sales — intro site

The marketing and waitlist site for **Nkabom Sales**, the offline-first stock and sales app for shops in Ghana.
Plain HTML, CSS and JavaScript: no build step, no framework. Open `index.html` in a browser or upload the folder to any static host (Vercel, Netlify, GitHub Pages).

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home: hero with an interactive phone demo, features, pricing summary, waitlist form, quick FAQ |
| `features.html` | All features, offline simulator, shop types |
| `pricing.html` | Fee rules (10p / 20p / 10p per bag), monthly cost calculator, how fees are paid |
| `faq.html` | FAQ and the Nkabom family of apps |
| `waitlist.html` | Full waitlist form, what happens next, WhatsApp / email contact |
| `style.css` | All styles. Brand tokens at the top match the app (blue `#2563EB`, Outfit + DM Sans) |
| `script.js` | Demo, calculator, waitlist form. **Settings are at the top of the file** |
| `waitlist.sql` | Supabase table for waitlist sign-ups |
| `assets/` | Nkabom mark (`nkabom-mark.svg`, white version) and app icons |

The fee rules on the site follow `src/utils/pricing.ts` in the app (`SYSTEM_FEE_RULES`). If those change, update `FEES` in `script.js` and the copy on `index.html`, `pricing.html` and `faq.html`.

## Before going live

Open `script.js` and edit `CONFIG` at the top:

1. `whatsappNumber`: already set to `233248745662`. Change it here if your number changes.
2. `email`: your contact email.
3. Connect the waitlist (below).

Also replace `https://nkabomsales.example` in the `<link rel="canonical">` tags with the real domain.

## Connecting the waitlist

Until you connect a backend, the form still works: after someone fills it in, they are asked to send their details to you on WhatsApp or by email (pre-filled message). To collect sign-ups automatically, choose one:

### Option A: Supabase (recommended, same backend as the app)

1. In the Supabase dashboard, open **SQL Editor**, paste `waitlist.sql`, and run it.
2. Go to **Project Settings → API** and copy the **Project URL** and the **anon public** key.
3. In `script.js` set `supabaseUrl` and `supabaseAnonKey`.

The anon key is meant to be public. The table's security rules only let visitors *add* a row; nobody can read the list from the browser. View sign-ups in **Table Editor → waitlist**, and tick `contacted` once you've reached out.

### Option B: a form service

Create a form on Formspree (or any service that accepts a JSON `POST`) and put its URL in `formEndpoint`.

## Fields collected

`name`, `phone` (stored as `+233XXXXXXXXX`), `shop_type` (`container`, `provision`, `minimart`, `supermarket`, the same values as the app), and optionally `shop_name`, `location`, `daily_sales`, `current_method`, plus `source` (which form they used).
