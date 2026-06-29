# Shared Utilities & Starter Templates

This directory contains reusable code extracted from common patterns found across
challenge submissions. Use these to avoid duplicating boilerplate in every
submission.

## Directory Structure

```
shared/
├── utils/                        # Framework-agnostic helpers
│   ├── base.css                  # CSS reset & base styles
│   ├── nav.js                    # Active-link highlighting & smooth scroll
│   └── deploy-arweave.mjs        # Deploy static files to Arweave via Turbo SDK
│
├── challenge1-file-routing/      # Starter for Challenge 1 (File-based Routing)
│   ├── index.html
│   ├── pages/about.html
│   ├── pages/contact.html
│   └── assets/
│       ├── styles.css
│       └── nav.js
│
├── challenge2-ssg/               # Starter for Challenge 2 (Static Site Generation)
│   ├── .eleventy.js              # Shared Eleventy config (passthrough, filters)
│   ├── package.json
│   └── src/
│       ├── _includes/layout.njk  # Base Nunjucks layout
│       └── index.md
│
└── challenge3-csr/               # Utilities for Challenge 3 (Client-Side Rendering)
    └── src/
        └── arweave.js            # Arweave init, wallet helpers, address formatting
```

## What was deduplicated

| Pattern | Where it appeared | Shared solution |
|---|---|---|
| HTML boilerplate (`<!DOCTYPE>`, meta charset/viewport, header/nav/footer) | Every HTML page in every Challenge 1 submission | `challenge1-file-routing/` starter template |
| CSS reset (body margin/padding, font-family, nav flex layout, footer fixed) | `xMevan`, `kewodsol`, `irvanfzi`, `satriatrader87`, `cuitmeairdrop` stylesheets | `utils/base.css` |
| Active-link highlighting & smooth-scroll JS | `xMevan/challenge1/assets/script.js`, `kewodsol/challenge1/assets/script.js` | `utils/nav.js` |
| Eleventy config (dir settings, passthrough copy, date filter, relative-URL filter) | `xMevan/challenge2/.eleventy.js`, `cuitmeairdrop/challenge2/.eleventy.js` | `challenge2-ssg/.eleventy.js` |
| Nunjucks base layout (DOCTYPE, head, content, footer) | `xMevan/challenge2/src/_includes/layout.njk`, `satriatrader87/challenge2/src/_includes/base.njk` | `challenge2-ssg/src/_includes/layout.njk` |
| Arweave deploy script (recursive upload, manifest generation) | `cuitmeairdrop/challenge2/deploy-website.mjs` | `utils/deploy-arweave.mjs` |
| Arweave client init, balance query, wallet file read/download, address formatting | `asriqul/challenge3/src/WalletConnection.jsx` | `challenge3-csr/src/arweave.js` |

## How to use

### Challenge 1
Copy `shared/challenge1-file-routing/` into `submissions/YourName/challenge1/`
and customise the HTML content, page titles, and styles.

### Challenge 2
Copy `shared/challenge2-ssg/` into `submissions/YourName/challenge2/`, run
`npm install`, then `npm run build` to generate the site. Extend the Eleventy
config or layout as needed.

### Challenge 3
Import the helpers from `shared/challenge3-csr/src/arweave.js` into your React /
Vue / Svelte component:

```js
import { arweave, getBalance, formatAddress, readWalletFile, downloadWalletFile } from "../../../shared/challenge3-csr/src/arweave";
```
