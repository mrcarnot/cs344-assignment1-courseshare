# CourseShare – Course Material Sharing Board

**CS344 Web Engineering – Assignment 1 (Client-side web application)**
**Student number / assigned idea: #37 – Course Material Sharing Board**
**Live app:** https://mrcarnot.github.io/cs344-assignment1-courseshare/
**Instructor's additional rule / data variant:** _TODO: write the rule given by the instructor here and apply it (see "Assigned rule" below)._

## What it does
A student can browse course notes, slides, past papers and links shared by classmates, filter/search/sort them, mark materials as helpful, and share their own material through a validated form. See [DESIGN.md](DESIGN.md) for the user/problem, wireframes, WDLC stages and client-vs-server split.

## Setup (no backend, no build step)
1. Download or clone this repository.
2. Open `index.html` in any modern browser (double-click it).
   - Optional local server: `python -m http.server 8000` and visit http://localhost:8000
3. Data is stored in the browser's `localStorage`. To reset to the sample data, clear site data (DevTools > Application > Clear storage).

## Requirements checklist
| Requirement | Where |
|---|---|
| Semantic HTML only (header/nav/main/section/footer, labelled form) | `index.html` |
| Form with browser validation (`required`, `type=url`, `type=number min/max`, `pattern`, `minlength`) | "Share a material" form |
| Selectors, box model, Flexbox/Grid, 2 breakpoints (600px tablet, 960px desktop) | `styles.css` |
| Variables, functions, arrays, conditionals, DOM events | `app.js` |
| Interaction 1: live search + course/type filter + sort | Browse section |
| Interaction 2: validated sharing with duplicate check; calculated board summary; helpful toggle | Share + Summary |
| Empty / invalid input handled | empty-state message, whitespace-only check, duplicate check, corrupted-storage fallback |
| 6+ sample records | 7 records in `SAMPLE` array in `app.js` |

## Screenshots
| Desktop | Tablet | Mobile |
|---|---|---|
| ![desktop](screenshots/desktop.png) | ![tablet](screenshots/tablet.png) | ![mobile](screenshots/mobile.png) |

## Assigned rule
_TODO: Add the instructor's additional rule/data variant for student #37 here and describe how it is implemented (it was not included in the files provided)._

## AI assistance and attribution
- AI assistance (Claude Code) was used to help generate the code and documents; I reviewed it and must be able to explain and modify it.
- No frameworks, templates or external libraries are used. Sample records are invented; the `example.com` links are placeholders.
- No credentials or private data are included.
