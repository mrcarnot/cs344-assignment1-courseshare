# CourseShare – Course Material Sharing Board (Assignment 3)

**CS344 Web Engineering – Full-stack MERN application**
**Student:** Muhammad Saad Bilal, CMS 521533
**Assigned idea:** #37 – Course Material Sharing Board

A React interface and Express REST API storing data in MongoDB. It keeps the records and features of Assignments 1 and 2 and adds accounts, roles and **bookmarks** (the new feature): a signed-in user can save materials and show only their saved ones.

## Run it locally
Needs Node.js 22 or newer. Run from this folder.

1. `npm install`
2. Copy `.env.example` to `.env`. Fill in `JWT_SECRET` (32 or more random characters) and `SEED_PASSWORD` (8 or more).
3. In a first terminal: `npm run db` and leave it running. The first run downloads MongoDB 7.0 (about 600 MB), so it needs internet and a few minutes. Do this before a demo.
   Skip this step if you already run MongoDB or use Atlas, and set `MONGODB_URI` in `.env`.
4. In a second terminal: `npm run seed`, then `npm run build`, then `npm start`
5. Open http://localhost:4000

Demo accounts, both with your `SEED_PASSWORD`: `student@example.com` and `admin@example.com`.
To start again with fresh data: `npm run seed -- --reset` (this deletes the database in `MONGODB_URI`).

For development, `npm start` and `npm run dev:client` together give live reload at http://localhost:5173.

There is no hosted copy, so this stage is demonstrated locally.

## Tests
`npm test` starts a temporary MongoDB and server, and checks normal and unauthorized operations. All 15 tests passed. Headless Chrome checks also passed for layout at four widths, sign-in, create, edit, delete, voting, bookmarks, and loading, empty and error states.

## Roles
| Action | Visitor | Student | Admin |
|---|---|---|---|
| Browse and search | yes | yes | yes |
| Share, vote, bookmark | no | yes | yes |
| Edit or delete | no | own materials | any material |

## Safety
- Passwords are hashed with bcrypt. Secrets come from `.env`, which is not committed.
- The sign-in token is in an HttpOnly, SameSite=Strict cookie. Changes also need a custom header, against CSRF.
- The server validates every field, chooses the author, owner and role itself, and accepts only text for sign-in.
- Search text is escaped before it is used in a pattern. React escapes text on output.

## Data mapping: PHP (SQLite) to MongoDB
| Assignment 2 | Assignment 3 | Change |
|---|---|---|
| `materials` table | `materials` collection | One document per row |
| `id` | `_id` | ObjectId |
| `title`, `course`, `type`, `week`, `url`, `author` | same names | `titleKey` added for the case-insensitive unique index |
| `description`, `created_at` | `desc`, `created` | Renamed |
| `base_helpful` | `baseHelpful` | Same meaning |
| `helpful_votes` table | `materials.helpfulBy` array | Embedded user ids |
| `owner` (session id) | `materials.owner` | Reference to `users` |
| none | `users` collection | `name, email, passwordHash, role, bookmarks[]` |
| `UNIQUE (course, title)` | unique index `{course, titleKey}` | Same rule |

## Three stages in this repository
Assignment 1 is at the repository root, Assignment 2 in `assignment2/`, Assignment 3 in `assignment3/`.

## Limitations
- The count of failed sign-ins is kept in memory and resets when the server restarts.
- There is no password reset or email verification.
- The list is not paginated.

See [API.md](API.md) for the REST API.

## Screenshots
| Desktop | Tablet | Mobile |
|---|---|---|
| ![desktop](screenshots/desktop.png) | ![tablet](screenshots/tablet.png) | ![mobile](screenshots/mobile.png) |

| Signed in | Saved | Validation error | Load error |
|---|---|---|---|
| ![signed in](screenshots/signed-in.png) | ![saved](screenshots/saved.png) | ![invalid](screenshots/validation-error.png) | ![error](screenshots/error-state.png) |

## AI assistance and attribution
AI assistance (Claude Code) was used to generate the code, tests and documents. Libraries used: React, Express, Mongoose, bcryptjs, jsonwebtoken, cookie-parser, Vite, @vitejs/plugin-react and mongodb-memory-server. Sample records are invented and the `example.com` links are placeholders.
