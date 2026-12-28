# Campus Tutor

[Visit the website](https://wings-uhm.github.io/CampusTutor/)

The site offers quick guides for students and instructors in English and Simplified Chinese. The voltage divider demo uses a fictional set of notes and three prewritten responses. The course workspace runs separately.

## Local preview

From this directory, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the preview](http://127.0.0.1:8000/). No build step or dependencies are required.

## Publishing

GitHub Pages serves the root of `main`. Keep asset paths relative to the project directory. Edit both languages in `index.html` together. The navigation, theme, and language preferences are handled by `site.js`.

Keep course files, student records, credentials, and application code out of this public repository.
