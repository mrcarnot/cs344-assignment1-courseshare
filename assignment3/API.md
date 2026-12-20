# REST API

Base path `/api`. Bodies are JSON. Every request other than GET must send `X-Requested-With: CourseShare`.
Signing in sets an HttpOnly cookie that lasts one day.

| Method and path | Who | Body or query | Success |
|---|---|---|---|
| `POST /auth/register` | anyone | `name, email, password` | 201 |
| `POST /auth/login` | anyone | `email, password` | 200 |
| `POST /auth/logout` | anyone | | 204 |
| `GET /auth/me` | anyone | | 200 |
| `GET /materials` | anyone | `q, course, type, sort, saved=1` (saved needs sign-in) | 200 |
| `GET /materials/:id` | anyone | | 200 |
| `POST /materials` | signed in | `title, course, type, week, url, desc` | 201 |
| `PUT /materials/:id` | owner or admin | same as create | 200 |
| `DELETE /materials/:id` | owner or admin | | 204 |
| `PUT` / `DELETE /materials/:id/helpful` | signed in | | 200 |
| `PUT` / `DELETE /materials/:id/bookmark` | signed in | | 200 |

## Errors
`{ "error": "message", "fields": { "title": "message" } }` (`fields` only for invalid input)

| Status | Meaning |
|---|---|
| 400 | Body is not valid JSON |
| 401 | Not signed in, or wrong email or password |
| 403 | Not the owner, or the request header is missing |
| 404 | No such record or route |
| 409 | Duplicate email, or duplicate title in a course |
| 422 | Invalid input |
| 429 | Too many failed sign-ins |
| 500 | Server error |
