# CourseShare – Course Material Sharing Board (Assignment 2)

**CS344 Web Engineering – PHP and Fetch application**
**Student:** Muhammad Saad Bilal, CMS 521533
**Assigned idea:** #37 – Course Material Sharing Board

This extends the Assignment 1 board with a PHP server, a SQLite database and a JSON endpoint. The user, the records and the look are the same.

## Run it locally
Needs PHP 8.5 with the `pdo_sqlite` extension (included with PHP). No Composer, no build step. Run these from this folder:

```
php -d extension=pdo_sqlite db/seed.php
php -d extension=pdo_sqlite -S localhost:8000 -t public
```

Then open http://localhost:8000.

- To reset the data: `php -d extension=pdo_sqlite db/seed.php --reset`
- If your PHP already enables `pdo_sqlite`, leave out `-d extension=pdo_sqlite`.
- GitHub Pages cannot run PHP, so this stage is demonstrated locally.

## Run the tests
```
php -d extension=pdo_sqlite tests/run.php
```
The tests start their own server with a temporary database. See [TESTS.md](TESTS.md).

## Files
| Path | Contents |
|---|---|
| `db/schema.sql`, `db/seed.php` | Tables and the seven sample records |
| `src/db.php` | PDO connection |
| `src/security.php` | Session, CSRF token, HTML encoding |
| `src/materials.php` | Validation and queries |
| `public/api.php` | JSON endpoint |
| `public/index.php`, `app.js`, `styles.css` | Page, Fetch interface and layout |

## JSON endpoint
| Request | Action | Success |
|---|---|---|
| `GET api.php?q=&course=&type=&sort=` | List, courses and summary | 200 |
| `GET api.php?id=1` | Read one | 200 |
| `POST api.php` | Create | 201 |
| `PUT api.php?id=1` | Update (owner only) | 200 |
| `DELETE api.php?id=1` | Delete (owner only) | 200 |
| `POST api.php?action=helpful&id=1` | Add or remove your vote | 200 |

Errors: 400 bad JSON or action, 403 bad CSRF token or not the owner, 404 missing record, 405 wrong method, 409 duplicate, 422 invalid input, 500 server error.

## Protections
- Every query that contains user input uses a prepared statement. Sort order comes from a fixed list.
- All input is validated on the server, whatever the browser did.
- PHP output uses `htmlspecialchars`; JavaScript uses `textContent`.
- Every change needs the session's CSRF token.
- Each session gets a random owner id. Only that session can edit or delete what it created.
- Browser storage holds only the chosen sort order.

## Limitations
- There are no user accounts. Ownership lasts as long as the session (up to 24 hours), and the seeded records cannot be edited.
- One helpful vote per session, so a new session can vote again.
- No course scaffold was available, so the session and CSRF code is written here.

## Screenshots
| Desktop | Tablet | Mobile |
|---|---|---|
| ![desktop](screenshots/desktop.png) | ![tablet](screenshots/tablet.png) | ![mobile](screenshots/mobile.png) |

| Edit and delete | Validation error | Empty | Load error |
|---|---|---|---|
| ![owner](screenshots/owner-actions.png) | ![invalid](screenshots/validation-error.png) | ![empty](screenshots/empty-state.png) | ![error](screenshots/error-state.png) |

## AI assistance and attribution
AI assistance (Claude Code) was used to generate the code, tests and documents. No frameworks, templates or external libraries are used. Sample records are invented and the `example.com` links are placeholders.
