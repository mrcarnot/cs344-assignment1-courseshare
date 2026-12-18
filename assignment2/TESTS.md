# Test cases

## Automated API tests
Run `php -d extension=pdo_sqlite tests/run.php`. Result on PHP 8.5.12: 18/18 passed.

| # | Case | Expected | Result |
|---|---|---|---|
| 1 | List seeded records | 200, 7 records | Pass |
| 2 | Missing input | 422 with field errors | Pass |
| 3 | `ftp://` link | 422 | Pass |
| 4 | Week 17 | 422 | Pass |
| 5 | Broken JSON | 400 | Pass |
| 6 | Wrong CSRF token | 403 | Pass |
| 7 | Valid create | 201, course code tidied | Pass |
| 8 | Duplicate title in a course | 409 | Pass |
| 9 | Successful update by owner | 200 | Pass |
| 10 | Update by another session | 403 | Pass |
| 11 | Delete by another session | 403 | Pass |
| 12 | Delete a seeded record | 403 | Pass |
| 13 | Helpful vote on, then off | Count 1, then 0 | Pass |
| 14 | SQL injection text in search | No matches | Pass |
| 15 | `%` in search | Treated as text | Pass |
| 16 | Script tag in a title | Encoded in PHP page | Pass |
| 17 | Delete by owner, then read | 200, then 404 | Pass |
| 18 | PATCH request | 405 | Pass |

## Browser checks (headless Chrome)
All passed: no horizontal overflow at 320, 390, 768 and 1280px; loading, success, empty and error states; "Try again"; empty-form message; server error shown beside the form; create, edit and delete without page reload; keyboard focus kept after "Helpful"; sort preference remembered; no JavaScript errors.
