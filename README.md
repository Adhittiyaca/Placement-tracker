# Placement Tracker (MERN)

A full-stack web app that helps students track internship and job applications from "Applied" to "Offer", with deadline warnings.

**Live demo:** https://placement-tracker-steel-five.vercel.app
**API health check:** https://placement-tracker-tn4r.onrender.com/api/health

## The Problem
During placement season a student applies to 20-50 companies. Details end up scattered across emails, chats and spreadsheets. Students then miss assessment deadlines, forget which role they applied for, and cannot see where they stand overall.

## The Solution
One place to record every application and its current stage. The user can search, filter by stage, sort by deadline, update status in one click, and see overdue and due-soon warnings plus live counts per stage.

## User Workflow
1. Add an application (company, role, deadline, link, notes).
2. As the process moves, change its status (Applied -> Assessment -> Interview -> Offer / Rejected).
3. Search, filter or sort to find any application quickly.
4. Check the dashboard counts and the overdue / due-soon banner.

## Features
- Add, edit and delete applications (company, role, status, deadline, link, notes)
- Quick status change from the list
- Deadline per application with overdue / due-today / due-soon warnings (active stages only)
- Search by company or role, filter by status, sort by nearest deadline or newest
- Dashboard counts per status (MongoDB aggregation) plus overdue and due-this-week counts
- Server-side validation and centralized error handling; errors are shown in the UI
- Automated API tests (Jest, Supertest, in-memory MongoDB)

## Technologies Used
- **MongoDB** with Mongoose (MongoDB Atlas for hosting)
- **Express.js** and **Node.js** (REST API)
- **React 18** with Vite
- **Tailwind CSS**
- **Jest** and **Supertest** for tests

## Architecture
```
client (React + Vite)  --/api proxy-->  server (Express)  -->  MongoDB
```
```
server/src
  models/       Mongoose schema and validation
  routes/       REST endpoints
  middleware/   central error handler
  app.js        Express app (also used by tests)
  server.js     DB connection and server start
client/src
  App.jsx       main page, state and UI
  api.js        fetch helper for the API
```

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/applications?status=&q=&sort=deadline | list, filter, search, sort |
| GET | /api/applications/stats | counts per status, overdue, due soon |
| POST | /api/applications | create |
| PUT | /api/applications/:id | update |
| DELETE | /api/applications/:id | delete |

## Setup and Installation
Prerequisites: Node.js 18+ and a MongoDB database (local MongoDB or a free MongoDB Atlas cluster).

```bash
git clone https://github.com/Adhittiyaca/placement-tracker.git
cd placement-tracker
npm run install:all
```
Create `server/.env` (copy `server/.env.example`) and set your database:
```
PORT=5000
MONGO_URI=<your MongoDB connection string>
```

## Running the Application
Open two terminals in the project root:
```bash
npm run server   # API on http://localhost:5000
npm run client   # app on http://localhost:5173
```

## Running the Tests
```bash
npm test
```
The tests cover create, validation errors, filtering, search, sorting by deadline, update, delete, invalid and missing ids, and stats.
## Screenshots
![Home](docs/home.png)
![Add application form](docs/form.png)
![Sorted by deadline](docs/sorted.png)

## Known Limitations
- No authentication (single-user app)
- No pagination
- All data entry is manual
- Deadline reminders are visual only (no email or notifications)
- Sorting by deadline is done in Node (fine for small lists)

## AI Development Experience (Code0)
I built the base application with AI assistance (planning and initial code generation). I then used the Code0 VS Code extension (OpenRouter, Auto free model) to understand, review and test it. I read and tested every file so I can explain it.

### 1. Understanding the API routes
**Prompt:** "Explain this file route by route. What does the wrap helper do and why is runValidators used in the PUT route?"
**How it helped:** It listed all 5 endpoints and explained that `wrap` forwards rejected promises to the Express error handler, and that `runValidators` makes update queries enforce the schema.
**What I verified:** I checked both in `routes/applications.js` and sent a PUT with an invalid status, which returned 400. Code0 did not mention `validateId`.
**Outcome:** I can explain the error flow and why update queries need `runValidators`.
![Task 1](docs/code0/task1-explain-routes.png)

### 2. Reviewing the deadline logic
**Prompt:** "Review the deadlineInfo function in this file. Check for bugs or edge cases with dates, time zones and statuses. Do not change any code yet."
**How it helped:** It pointed to time-zone problems between UTC-stored dates and the local "today".
**What I verified:** I tested deadlines for yesterday, today and tomorrow and found an off-by-one error. I rejected its Math.floor suggestion and its floating-point concern, because the real cause was the time zone.
**Outcome:** I fixed it by comparing calendar dates only, so "Due today" and "Overdue" show correctly.
![Task 2](docs/code0/task2-review-deadline.png)

### 3. Adding a test for search
**Prompt:** "Suggest one more test for this API test file. Cover searching by company name or updating with an invalid status. Show only the test code."
**How it helped:** It wrote a test that checks `?q=acme` returns only "Acme Corp".
**What I verified:** I traced why it passes (case-insensitive regex on company and role), added it, and ran `npm test` with all tests passing. I changed the query to a non-matching value to confirm it fails when it should.
**Outcome:** The test is added and confirms the search feature.
![Task 3](docs/code0/task3-test.png)

### 4. Finding edge cases
**Prompt:** "What edge cases or bugs could break these endpoints? For example a bad status filter, a very long search text, or an invalid sort value. List them with a short reason each. Do not change any code."
**How it helped:** It listed possible problems such as invalid filters, long search text and no pagination.
**What I verified:** I tested each claim against the code. Several were wrong (empty strings are already rejected by `required`, and an empty status adds no filter). I found issues it missed, such as `?q=a&q=b` returning a 500.
**Outcome:** I added type checks on the `status` and `q` query parameters and CastError handling in the error handler, then re-ran the tests.
![Task 4](docs/code0/task4-edge-cases.png)
