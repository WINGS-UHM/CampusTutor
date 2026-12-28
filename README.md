# Campus Tutor

[Overview](https://wings-uhm.github.io/CampusTutor/) · [Quick start](https://wings-uhm.github.io/CampusTutor/quick-start/) · [Features](https://wings-uhm.github.io/CampusTutor/features/) · [Contribute](https://wings-uhm.github.io/CampusTutor/contribute/)

This repository hosts the project website and guides. GitHub Pages serves the root of `main`. Keep asset paths relative so links work in the project subdirectory. The [Campus Tutor application](https://github.com/WINGS-UHM/campus-tutor) runs separately. Screenshots use fictional course and student records.

## Preview locally

From the repository root, run the following command and open the [local website](http://127.0.0.1:8734/).

```sh
python3 -m http.server 8734 --bind 127.0.0.1
```

The pages use plain HTML, CSS and JavaScript. No build step or application credentials are needed. The heart uses a separate local service for development.

## Languages and contributions

English is built into each HTML file. Pages preload the saved language from `locales/`. Hovering over or focusing the language selector prepares the other translations unless the browser requests reduced data use. Supported languages are English, Simplified and Traditional Chinese, Japanese, Korean, Spanish and French. Keep the same keys in each translation. The site uses `data-i18n` for formatted text, `data-label` for accessible names and `data-alt` for images. Keep links, chapter IDs and the English labels shown in application screenshots intact.

1. [Open a website issue](https://github.com/WINGS-UHM/CampusTutor/issues/new) or fork this repository and create a branch.
2. Update the relevant pages and translations.
3. Check both themes on a phone and desktop. Test language selection, guide search, section links, keyboard navigation, reduced motion, card flipping and screenshot zoom.
4. Open a pull request describing the change.

Use synthetic examples. Keep private course materials, student records, credentials, databases and backups out of public issues, screenshots and commits.

## Likes and GitHub stars

The heart shows a shared total from a standalone Cloudflare Worker and D1 database. The website creates a random browser key on the first vote. D1 stores only its digest and the total. Removing a vote deletes that digest. The Worker uses Cloudflare rate limiting on writes. Clearing browser storage or using another browser creates a new identity. This is a reaction counter, not a count of unique students.

On reload, the heart shows the last confirmed state and count from this browser while it checks the latest total. The count also refreshes on a vote, when the page becomes visible and every minute while visible. Previous browser-only likes are not uploaded. The Worker has no connection to the teaching service. GitHub stars come separately from the unauthenticated public API for the product repository. The website hides the number when the repository is private.

### Run the local likes service

Use Wrangler 4 and Node.js 22 or later. In a fresh checkout, copy the example configuration once. Keep an existing local configuration if present.

```sh
cd likes
cp -n wrangler.example.toml wrangler.toml
npx wrangler d1 migrations apply DB --local
npx wrangler dev --local --ip 127.0.0.1 --port 8787 --var SITE_ORIGIN:http://127.0.0.1:8734
```

With the local Worker running, run `node --test likes/test.mjs` from the repository root. The test uses only the loopback address. To deploy, an authorized maintainer can set `database_id` under `[[d1_databases]]` in the ignored local configuration. Confirm the target account and database before applying any pending migrations with `npx wrangler d1 migrations apply DB --remote` and deploying with `npx wrangler deploy` from `likes/`.

## Assets

The wordmark and editorial text use [Newsreader](https://github.com/google/fonts/tree/main/ofl/newsreader), served locally under the [SIL Open Font License](fonts/newsreader-OFL.txt).
