# User Management: CodeIgniter 4 + Next.js

A user management application with a **CodeIgniter 4 REST API** (backend) and a
**Next.js + TypeScript** app (frontend). They talk to each other over HTTP using JSON.

You can list users in a table, create and edit them through a validated form,
and delete them after a confirmation step.

```
artist_shot/
├── backend/    CodeIgniter 4.7 REST API + MySQL   → http://localhost:8080
└── frontend/   Next.js 16 + React 19 + TypeScript → http://localhost:3000
```

| | Details |
|---|---|
| **API base URL the frontend expects** | `http://localhost:8080` (set with `NEXT_PUBLIC_API_URL` in `frontend/.env.local`) |
| **Database** | MySQL; the schema is created by migrations in `backend/app/Database/Migrations` |
| **Sample data** | 10 users from `backend/app/Database/Seeds/UserSeeder.php` |

---

## Requirements

| Tool | Version |
|---|---|
| PHP | 8.2+ with `intl`, `mbstring`, `json`, `mysqli`, `curl` (and `sqlite3` for the tests) |
| Composer | 2.x |
| MySQL / MariaDB | MySQL 5.7+ or MariaDB 10.3+ |
| Node.js | 22.12+ (with npm) |

---

## Quick start

Run the backend and the frontend in **two separate terminals**.

### 1. Backend (terminal 1)

```bash
cd backend
composer install
cp .env.example .env          # then set your MySQL username and password in .env
```

Create the database in MySQL:

```sql
CREATE DATABASE artist_shot_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Then:

```bash
php spark migrate              # create the users table
php spark db:seed UserSeeder   # add 10 sample users
php spark serve                # start the API on http://localhost:8080
```

Check it works: open http://localhost:8080/users and you should see a JSON list of 10 users.

### 2. Frontend (terminal 2)

```bash
cd frontend
npm install
cp .env.example .env.local     # NEXT_PUBLIC_API_URL=http://localhost:8080
npm run dev                    # start the app on http://localhost:3000
```

Open **http://localhost:3000**.

> **Ports:** the backend allows requests only from the origins listed in `CORS_ALLOWED_ORIGINS`
> in `backend/.env` (default `http://localhost:3000`). If you run the frontend on another
> port or domain, add it there and restart the backend.

---

## Environment files

Every setting is read from environment files. No credentials are stored in the code.
The real files are git-ignored; only the templates are committed.

| Template (committed) | Copy to (not committed) | Main settings |
|---|---|---|
| `backend/.env.example` | `backend/.env` | MySQL connection, `CORS_ALLOWED_ORIGINS` |
| `frontend/.env.example` | `frontend/.env.local` | `NEXT_PUBLIC_API_URL` |

---

## API overview

| Method | Endpoint | Success | Errors |
|---|---|---|---|
| `GET` | `/users` | `200` | |
| `GET` | `/users/{id}` | `200` | `404` |
| `POST` | `/users` | `201` | `400`, `422` |
| `PUT` | `/users/{id}` | `200` | `400`, `404`, `422` |
| `DELETE` | `/users/{id}` | `204` | `404` |

The request/response formats, validation rules and error examples are in [`backend/README.md`](backend/README.md).
[`backend/api.http`](backend/api.http) has a ready-made request for each endpoint (VS Code REST Client extension).

---

## Tests and checks

```bash
# Backend: API integration tests (PHPUnit). Uses an in-memory SQLite database, not your MySQL data.
cd backend
vendor/bin/phpunit

# Frontend: unit tests (Vitest), type check and lint
cd frontend
npm test
npx tsc --noEmit
npm run lint
```

---

## How it is built

### Backend ([details](backend/README.md))

- **Migrations** create the `users` table, with a `UNIQUE` index on `email` and `NOT NULL` on the required fields.
- **`UserModel`** (Model + Query Builder) holds the validation rules (required fields, email format, unique email),
  soft deletes and type casts, so the same rules apply everywhere users are saved.
- **`Users` controller** (`ResourceController`) only handles HTTP: it reads the JSON, calls the model
  and returns the right status code (`200`, `201`, `204`, `404`, `422`).
- **CORS** uses CodeIgniter's built-in `cors` filter, with allowed origins read from `.env`.
- **Integration tests** call every endpoint through the full stack (routes, filter, controller, model, database).

### Frontend ([details](frontend/README.md))

- **`lib/api.ts`**: the only place that calls `fetch`. It turns API errors into a typed `ApiError`
  (validation errors per field, 404, or "cannot reach the server").
- **`hooks/useUsers.ts`**: holds the list with its loading and error state. It updates the list from the server's
  response after a create, edit or delete, and cancels an older request when a newer one starts,
  so a slow old response can't overwrite newer data.
- **`components/`**: small reusable pieces: `UsersTable`, `UserForm` (one form for create and edit),
  `Modal` (native `<dialog>`), `ConfirmDialog`, plus `ui/` (Button, Alert, form fields, Spinner).
- **Validation runs twice:** in the browser for instant feedback (same rules as the backend),
  and on the server, which has the final say. Server errors such as "email already registered"
  are shown next to the matching field.

---

## Assumptions

- The task calls it the `USER` table; it is named `users` (CodeIgniter convention).
- `gender` is one of `male`, `female`, `other`.
- `age` is a whole number from 0 to 150.
- `telephone` is optional and allows common formats (digits, spaces, `+`, `-`, brackets; 7–30 characters).
- Deleting a user is a **soft delete**: the row is kept with `deleted_at` set, and the API treats it as gone (`404`).
  The deleted user's email stays reserved.
- `PUT` replaces the whole record, so all required fields must be sent.
- There is no authentication: the task does not ask for it. See answer Q5 in the submitted document for how it would be added.
