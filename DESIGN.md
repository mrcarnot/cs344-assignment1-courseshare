# Design Note and Wireframe – Idea #37 Course Material Sharing Board

## User and problem
**User:** a university student preparing for lectures and exams.
**Problem:** course notes, slides and past papers are scattered across chats and drives, so they are hard to find and easy to duplicate.
**Core workflow:** find a material (search/filter) → open it → mark it helpful → share their own material through a validated form.

## Wireframes (low-fidelity)

Mobile (<600px, one column)
```
+------------------------+
| CourseShare   [nav]    |
+------------------------+
| Who is this for?       |
| Browse materials       |
| [search.............]  |
| [course v] [type v]    |
| [sort v]  [Clear]      |
| Showing 7 of 7         |
| +--------------------+ |
| | Title              | |
| | CS344 Notes Wk3    | |
| | Open  [Helpful 7]  | |
| +--------------------+ |
| (cards stack)          |
| Share a material       |
| [fields stacked]       |
| [Share material]       |
| Summary (2x2 stats)    |
+------------------------+
```
Tablet (600-959px): 2-column filters, form and cards; 4 stat tiles in a row.
Desktop (>=960px)
```
+---------------------------------------------------+
| CourseShare      tagline             Browse Share |
+---------------------------------------------------+
| [search........][course][type][sort][Clear]       |
| +--------+ +--------+ +--------+                  |
| | card   | | card   | | card   |   3-col grid     |
| +--------+ +--------+ +--------+                  |
| Share a material: 3-column form grid              |
| Summary: [Total][Courses][Avg helpful][Top course]|
+---------------------------------------------------+
```

## WDLC stages
1. **Planning:** chose idea #37, defined user, problem and scope (client-only prototype).
2. **Analysis / requirements:** browse, filter, share, validate, summarise; records have title, course, type, week, link, author, description, helpful count, date.
3. **Design:** wireframes above, mobile-first layout, accessible labelled form, colour palette with sufficient contrast.
4. **Implementation:** semantic HTML, CSS (Flexbox/Grid, 2 breakpoints), vanilla JS (arrays, functions, events).
5. **Testing:** manual tests – empty search, whitespace-only title, duplicate title in same course, invalid URL/course code, week out of range, three viewport sizes, keyboard-only use.
6. **Deployment / maintenance:** open the static files or host on GitHub Pages; Assignments 2 and 3 add PHP/SQL and then MERN.

## Browser client vs server
| Runs in the browser (this stage) | Would run on a server (Assignments 2 and 3) |
|---|---|
| Rendering, form validation, filtering, sorting, duplicate check, summary calculations, helpful toggle, localStorage persistence (per-browser only) | Shared persistent storage in a database, authentication/ownership, server-side validation, JSON API, file hosting |

At this stage there is **no backend**; data is stored only in this browser's localStorage, so it is not shared between users.

## Security note
User text is rendered with `textContent` (never `innerHTML`), and links are only allowed if they start with `http(s)://`.
