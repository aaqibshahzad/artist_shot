# User Management: Frontend (Next.js + TypeScript)

The React app for managing users. It calls the CodeIgniter REST API in [`../backend`](../backend).

**Expects the API at:** `http://localhost:8080` (configurable, see below)

## Setup

Requires Node.js 22.12+.


```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The backend must be running (`php spark serve` in `backend/`).

### Configuration

| Variable | Purpose | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL of the CodeIgniter API, without a trailing slash | `http://localhost:8080` |

`NEXT_PUBLIC_` variables are built into the browser bundle, so restart `npm run dev`
(or rebuild for production) after changing it.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm test` | Unit tests (Vitest), run once |
| `npm run test:watch` | Unit tests in watch mode |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | TypeScript type check |

## Features

- Users table with loading skeleton, empty state and error message with **Try again**
- Create and edit in a modal form (one `UserForm` for both)
- Client-side validation with the same rules as the backend; server validation errors (for example a duplicate email) appear next to the field
- International telephone input mask: only digits and a leading `+`, grouped as you type (`+44 770 090 0123`), up to 15 digits
- Delete with a confirmation dialog
- Success messages after create, edit and delete

## Structure

```
src/
├── app/
│   ├── layout.tsx            # HTML shell, fonts, page title
│   └── page.tsx              # renders <UserManager />
├── types/user.ts             # User, UserInput, form values, field errors
├── lib/
│   ├── api.ts                # fetch wrapper + usersApi (list/get/create/update/remove) + ApiError
│   ├── userForm.ts           # client validation and form ↔ API conversion
│   ├── phone.ts              # telephone input mask (formatting + cursor position)
│   └── *.test.ts             # Vitest unit tests for the two modules above
├── hooks/useUsers.ts         # list state: loading, error, reload, create/update/delete
└── components/
    ├── UserManager.tsx       # the screen: header, list, dialogs, success messages
    ├── UsersTable.tsx        # table + loading skeleton
    ├── UserForm.tsx          # create/edit form
    ├── Modal.tsx             # reusable modal (native <dialog>)
    ├── ConfirmDialog.tsx     # delete confirmation
    └── ui/                   # Button, Alert, Spinner, TextField/SelectField
```

## Design decisions

- **Client components.** The data lives in a separate API and changes with every create, edit and delete,
  so the users screen is a client component (`"use client"`). Server rendering would add no benefit here.
- **One API module.** Components never call `fetch` directly. `lib/api.ts` handles the base URL, JSON
  and errors in one place, and returns typed data.
- **No extra state library.** The app has one list of server data, so a small custom hook (`useUsers`)
  is enough. It updates the list from each API response instead of fetching everything again.
  In a larger app, a server-state library such as TanStack Query would handle caching and refetching.
- **Race conditions.** Each list request gets an `AbortController`. Starting a new request cancels the
  previous one, so an older response can never overwrite newer data.
- **Accessible forms and dialogs.** Labels are linked to inputs, errors use `aria-invalid` and
  `aria-describedby`, the first invalid field gets focus, and modals use the native `<dialog>` element
  (focus trap and Esc key built in).
- **Tailwind CSS** for styling, with no UI component library, to keep dependencies small.
- **Unit tests for pure logic.** `lib/userForm.ts` and `lib/phone.ts` have no React in them, so they are tested
  directly with Vitest (validation rules, form ↔ API conversion, country codes, the 15-digit limit, cursor position).
