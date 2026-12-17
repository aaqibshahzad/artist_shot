# User Management API: Backend (CodeIgniter 4)

A JSON REST API for the `USER` resource, built with **CodeIgniter 4.7** and **MySQL**.
The React (Next.js) frontend in `../frontend` uses this API.

**API base URL (local):** `http://localhost:8080`

---

## Requirements

- PHP **8.2+**, with the `intl`, `mbstring`, `json`, `mysqli` and `curl` extensions
  (`sqlite3` is also needed to run the tests)
- Composer 2
- MySQL 5.7+ or MariaDB 10.3+

> This project was developed with Laragon on Windows, but any PHP + MySQL setup works.

---

## Setup

```bash
# 1. Go to the backend folder
cd backend

# 2. Install dependencies
composer install

# 3. Create your environment file and fill in your database credentials
cp .env.example .env

# 4. Create the database (in MySQL)
#    CREATE DATABASE artist_shot_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 5. Run the migrations (creates the `users` table)
php spark migrate

# 6. Seed 10 sample users
php spark db:seed UserSeeder

# 7. Start the API server
php spark serve
```

The API is now running at **http://localhost:8080**.

### Configuration (`.env`)

All configuration is read from `.env`. No credentials are stored in the code.

| Key | Purpose | Example |
|---|---|---|
| `CI_ENVIRONMENT` | `development` or `production` | `development` |
| `app.baseURL` | Base URL of the API | `http://localhost:8080/` |
| `database.default.*` | MySQL connection | `hostname`, `database`, `username`, `password`, `port` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated list of frontend origins allowed to call the API | `http://localhost:3000` |

> `.env.example` is the template for this project. The `env` file is CodeIgniter's
> reference of every available setting, kept only for reference.

---

## API

All requests and responses use JSON (`Content-Type: application/json`).

| Method | Endpoint | Description | Success | Errors |
|---|---|---|---|---|
| `GET` | `/users` | List all users, newest first | `200` | |
| `GET` | `/users/{id}` | Get one user | `200` | `404` |
| `POST` | `/users` | Create a user | `201` | `400`, `422` |
| `PUT` | `/users/{id}` | Replace a user (full record required) | `200` | `400`, `404`, `422` |
| `DELETE` | `/users/{id}` | Delete a user (soft delete) | `204` | `404` |

`400` is returned only when the request body is not valid JSON.

### User object

```json
{
  "id": 1,
  "first_name": "John",
  "last_name": "Doe",
  "email": "john.doe@example.com",
  "gender": "male",
  "telephone": "+44 7700 900123",
  "age": 28,
  "created_at": "2026-12-17 19:00:00",
  "updated_at": "2026-12-17 19:00:00",
  "deleted_at": null
}
```

### Validation rules

| Field | Rules |
|---|---|
| `first_name` | required, max 100 characters |
| `last_name` | required, max 100 characters |
| `email` | required, valid email format, max 191 characters, **unique** |
| `gender` | required, one of `male`, `female`, `other` |
| `telephone` | optional; 7–30 characters: digits, spaces, `+`, `-`, `(`, `)` |
| `age` | required, whole number from 0 to 150 |

### Error responses

Validation error (`422`). Each invalid field has its own message:

```json
{
  "status": 422,
  "error": 422,
  "messages": {
    "email": "This email is already registered.",
    "age": "The age field is required."
  }
}
```

Not found (`404`):

```json
{
  "status": 404,
  "error": 404,
  "messages": {
    "error": "User 99999 not found."
  }
}
```

### Trying the API

[`api.http`](api.http) contains a ready-made request for every endpoint and status code.
Open it in VS Code with the [REST Client](https://marketplace.visualstudio.com/items?itemName=humao.rest-client)
extension and click **Send Request** above each one.

---

## Database

- **Migrations:** [`app/Database/Migrations`](app/Database/Migrations)
  - `CreateUsersTable`: creates the `users` table
  - `AddDeletedAtToUsers`: adds the `deleted_at` column for soft deletes
- **Seeder:** [`app/Database/Seeds/UserSeeder.php`](app/Database/Seeds/UserSeeder.php) creates 10 sample users
  (Faker with a fixed seed, so the data is the same on every run).
  ⚠️ It empties the table first. Use it only in development.

### `users` table

| Column | Type | Notes |
|---|---|---|
| `id` | INT UNSIGNED | Primary key, auto-increment |
| `first_name` | VARCHAR(100) | NOT NULL |
| `last_name` | VARCHAR(100) | NOT NULL |
| `email` | VARCHAR(191) | NOT NULL, **UNIQUE** index |
| `gender` | ENUM('male','female','other') | NOT NULL |
| `telephone` | VARCHAR(30) | NULL (optional) |
| `age` | TINYINT UNSIGNED | NOT NULL |
| `created_at` / `updated_at` | DATETIME | Set automatically by the model |
| `deleted_at` | DATETIME | NULL; set when a user is soft-deleted |

Useful commands:

```bash
php spark migrate:status     # show which migrations have run
php spark migrate:refresh    # drop and rebuild all tables (deletes data)
```

---

## Tests

```bash
vendor/bin/phpunit
# or
composer test
```

[`tests/feature/UsersApiTest.php`](tests/feature/UsersApiTest.php) contains **integration tests** for every endpoint.
Each test sends a real HTTP request through the routes, CORS filter, controller, model validation and database,
then checks the status code, the JSON response and the database state.

They cover:

- the list, show, create, update and delete success paths
- `404` for unknown users
- `422` for invalid fields, a duplicate email, another user's email on update, and a partial `PUT` body
- keeping your own email on update is allowed
- delete is a soft delete: the user disappears from the API but the row stays in the database

The tests do **not** use your MySQL database. Each test runs on a fresh in-memory SQLite database
(`Config\Database::$tests`), migrated and seeded before it starts.

---

## Project structure

```
app/
├── Config/
│   ├── Cors.php            # CORS settings (allowed origins read from .env)
│   └── Routes.php          # /users routes + OPTIONS preflight routes
├── Controllers/
│   └── Users.php           # REST controller: HTTP in, HTTP status + JSON out
├── Database/
│   ├── Migrations/         # schema
│   └── Seeds/UserSeeder.php
└── Models/
    └── UserModel.php       # table mapping, validation rules, soft deletes, type casts
tests/
└── feature/UsersApiTest.php
api.http                    # manual API requests (REST Client)
```

---

## Design decisions and assumptions

- **Table name `users`.** The task calls it the `USER` table; the plural name follows the usual CodeIgniter convention.
- **Validation lives in the model** (`UserModel::$validationRules`), so the same rules apply wherever users are saved
  (API, seeder, a future job). The controller only handles HTTP: it reads the input, calls the model and picks the status code.
- **Unique email in two places:** a validation rule (for a clear `422` message) and a database `UNIQUE` index
  (so duplicates cannot get in even if two requests arrive at the same time).
- **`PUT` replaces the whole record**, so every required field must be sent. A partial body returns `422`.
  (CodeIgniter's `resource()` also maps `PATCH` to the same method, with the same full validation.)
- **`422 Unprocessable Entity` for validation errors.** CodeIgniter's `failValidationErrors()` returns `400` by default,
  so the controller sets `422` explicitly, as the task requires.
- **Soft deletes.** `DELETE` sets `deleted_at` instead of removing the row, so data can be recovered.
  Deleted users are hidden from every endpoint and return `404`.
  Trade-off: a soft-deleted user's email stays reserved and cannot be reused by a new user.
- **`gender` is an ENUM** (`male`, `female`, `other`), and the same list is checked in validation.
- **`age` is 0–150** and **`telephone`** allows common phone formats (for example `+44 7700 900123`).
  The task does not define these limits, so these are reasonable assumptions.
- **Input is trimmed**, and an empty `telephone` is stored as `NULL`.
- **Numbers are returned as numbers.** Model casts turn `id` and `age` into integers in the JSON
  (MySQL returns them as strings).
- **CORS** uses CodeIgniter's built-in `cors` filter and allows only the origins listed in `.env`, not `*`.
