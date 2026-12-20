# Internship Tracker (MERN)

A full-stack web app that helps students track internship and job applications from "Applied" to "Offer".

## The Problem
During placement season a student applies to 20-50 companies. Details end up scattered across emails, WhatsApp, notes and spreadsheets. Students then miss assessment deadlines, forget which role they applied for, and cannot see where they stand overall.

## The Solution
One place to record every application and its current stage. The user can search, filter by stage, update status in one click, and see live counts per stage on a dashboard.

## User Workflow
1. Add an application (company, role, link, notes).
2. As the process moves, change its status (Applied -> Assessment -> Interview -> Offer/Rejected).
3. Search or filter to find any application quickly.
4. Check the dashboard counts to see overall progress.

## Features
- Add, edit, delete applications (company, role, status, link, notes)
- Quick status change from the list
- Search by company/role and filter by status
- Deadline per application with **overdue / due-soon** warnings (the core problem: missed deadlines)
- Sort by nearest deadline or newest
- Dashboard counts per status (MongoDB aggregation) plus overdue and due-this-week counts
- Server-side validation + centralized error handling; client shows errors
- Automated API tests (Jest + Supertest + in-memory MongoDB)

## Tech Stack
MongoDB + Mongoose · Express.js · React 18 (Vite) · Tailwind CSS · Node.js

## Architecture
```
client (React, Vite) --/api proxy--> server (Express) --> MongoDB
server/src: models/ (schema) · routes/ (REST) · middleware/ (errors) · app.js · server.js
```
| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/applications?status=&q=&sort=deadline | list/filter/search/sort |
| GET | /api/applications/stats | counts per status |
| POST | /api/applications | create |
| PUT | /api/applications/:id | update |
| DELETE | /api/applications/:id | delete |

## Setup
Prerequisites: Node 18+, MongoDB running locally (or a MongoDB Atlas URI).
```bash
git clone <your-repo-url> && cd internship-tracker
npm run install:all
# server/.env already has defaults; edit MONGO_URI if using Atlas
```

## Run
```bash
npm run server   # terminal 1 -> http://localhost:5000
npm run client   # terminal 2 -> http://localhost:5173
```
## Test
```bash
npm test
```

## Screenshots
_Add screenshots here (e.g. `docs/home.png`)._

## Known Limitations
- No authentication (single-user app)
- No pagination
- Sorting by deadline is done in Node (fine for small lists; use a DB sort/index for large data)
- Deadline reminders are visual only (no email/notifications)
- Basic URL validation only

## AI Development Experience (Code0)
> Replace each entry below with what you REALLY did. Be honest and specific.

1. **Understanding the codebase / planning** – Prompt: _"…"_. Code0 helped: _…_. I verified: _…_. Outcome: _…_
2. **Mongoose schema & validation** – Prompt: _"…"_. Helped: _…_. Verified by: _sending invalid payloads_. Outcome: _…_
3. **Express routes + error middleware** – Helped: _…_. Verified with: _Postman/tests_. Outcome: _…_
4. **React component / API integration** – Helped: _…_. Verified: _manual UI testing_. Outcome: _…_
5. **Testing & debugging** – Helped: _…_. Verified: _npm test passing_. Outcome: _…_
