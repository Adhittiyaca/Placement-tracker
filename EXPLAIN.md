# Explain-Everything Guide (for interview / viva)

## 1. Big picture (say this first)
"React frontend calls a REST API built with Express on Node.js. The API validates data with Mongoose schemas and stores it in MongoDB. Vite proxies /api calls to port 5000 in development so there are no CORS problems."

Request flow: Button click -> React handler -> api.js fetch -> Express route -> Mongoose model -> MongoDB -> JSON response -> React state -> UI re-renders.

## 2. Backend (server/src)
- **server.js** - loads .env, connects to MongoDB, starts listening only after the DB connects. Exits if the connection fails.
- **app.js** - creates the Express app, adds cors and express.json(), mounts routes, then notFound and errorHandler last. It is separate from server.js so tests can import the app without starting a real server.
- **models/Application.js** - schema with required company/role, enum status (5 values), maxlength limits, link regex, timestamps. This is the first validation layer.
- **routes/applications.js** - the 5 endpoints.
  - `wrap()` sends rejected promises to Express error handling, so no try/catch in every route.
  - `validateId` checks the ObjectId format and returns 400 instead of a Mongoose CastError.
  - GET builds a filter from query params. The search text is regex-escaped to avoid regex injection.
  - `/stats` uses an aggregation ($group by status).
  - POST/PUT pick only allowed fields from req.body so extra fields are ignored.
  - PUT uses `runValidators: true` because update queries skip validators by default, and `new: true` to return the updated doc.
  - 404 when the doc is not found.
- **middleware/errorHandler.js** - ValidationError -> 400 with messages; anything else -> 500 with a generic message (no internals leaked).

## 3. Frontend (client/src)
- **api.js** - one `request()` helper: parses JSON, throws an Error with the server message when response is not ok.
- **App.jsx**
  - State: items, stats, form, editingId, filter, query, error, loading.
  - `load` uses useCallback and reruns through useEffect when filter or query changes.
  - Promise.all fetches list and stats in parallel.
  - `submit` creates or updates depending on editingId.
  - Errors from the server show in the red banner.
  - Delete asks for confirmation first.
- **styles.css** - one line, `@import "tailwindcss"`. Styling is done with Tailwind utility classes in JSX (e.g. `rounded-xl bg-white p-5 shadow`). `sm:` prefixes make the layout responsive. `BADGE` and `BORDER` objects map each status to its colour classes. `field` and `btn` constants avoid repeating long class strings.
- **vite.config.js** - registers the `@tailwindcss/vite` plugin (Tailwind v4, no tailwind.config file needed).

## 4. Tests (server/tests)
Jest + Supertest against an in-memory MongoDB (no real DB touched). Covers create, validation errors, invalid status, filter, update, bad id (400), missing id (404), delete, stats.

## 5. Likely questions and short answers
- **Why Tailwind?** Utility classes keep styles next to markup, give a consistent design system and are fast to build with; no separate CSS files to manage.
- **Why separate app.js and server.js?** Testability.
- **Why Mongoose over the raw driver?** Schemas, validation, simpler queries.
- **Why runValidators on update?** Update queries bypass schema validators by default.
- **Why a proxy in Vite?** Avoids CORS in dev; browser sees one origin.
- **How is the search safe?** User text is escaped before building the RegExp.
- **What would you add next?** JWT auth with per-user data, pagination, deadline reminders, deployment.
- **Known limitations?** No auth, no pagination, basic URL validation.

## 6. Practice before submitting
1. Run the app and add, edit, delete, filter once.
2. Send a bad request in Postman (missing company, bad id) and read the error response.
3. Break one thing on purpose (e.g. remove `runValidators`) and see the test or behaviour change. This is the best proof you understand it.

## 7. Deadline feature (new)
- **Model:** optional `deadline` Date. An invalid value fails Mongoose casting and the API returns 400.
- **Sorting:** `?sort=deadline` sorts in Node. Applications without a deadline use `Number.MAX_SAFE_INTEGER`, so they go last (MongoDB would put nulls first).
- **Stats:** `overdue` = deadline before today, `dueSoon` = deadline within the next 7 days. Both count only active stages (Applied/Assessment/Interview), because an Offer or Rejected application no longer needs action.
- **Frontend:** `deadlineInfo()` in App.jsx computes days left with `Math.ceil` against the start of today, and returns the text and colour (red overdue/today, amber within 7 days, grey otherwise).
- **Why this feature?** It targets the real problem: students miss assessment deadlines.
