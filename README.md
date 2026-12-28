# Campus Tutor

[Overview](https://wings-uhm.github.io/CampusTutor/) · [Quick start](https://wings-uhm.github.io/CampusTutor/quick-start/) · [Features](https://wings-uhm.github.io/CampusTutor/features/) · [Contribute](https://wings-uhm.github.io/CampusTutor/contribute/)

This repository hosts the bilingual project website and user guides. The application runs separately. The screenshots were captured from a local Campus Tutor installation with fictional course and student records.

## Preview locally

From the repository root, run the following command and open the [local website](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

The site uses plain HTML, CSS and JavaScript. No build step or application credentials are needed.

## Contribute

1. [Open an issue](https://github.com/WINGS-UHM/CampusTutor/issues/new) or fork this repository and create a branch.
2. Edit the relevant page. Keep English and Simplified Chinese text together. The guide uses the article and heading IDs for direct links, search and navigation.
3. Check the pages on a phone and desktop in both themes. Test keyboard navigation, reduced motion, card flipping, screenshot zoom and guide search.
4. Open a pull request describing the change.

Use only synthetic examples. Keep private course files, student records, credentials and application code out of public issues, screenshots and commits.

## Files and publishing

GitHub Pages serves the root of `main`. Keep asset paths relative so links work in the project subdirectory.

- `index.html` contains the landing page and course cards.
- `quick-start/`, `features/` and `contribute/` each have an independent page.
- `style.css` and `site.js` are shared across all four pages.
- `screens/` contains the synthetic workspace captures.
- [Newsreader](https://github.com/google/fonts/tree/main/ofl/newsreader) and [Playball](https://github.com/google/fonts/tree/main/ofl/playball) are served locally under the [Newsreader license](fonts/newsreader-OFL.txt) and [Playball license](fonts/playball-OFL.txt).
