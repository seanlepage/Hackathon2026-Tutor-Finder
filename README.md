# JAC-OFT (Tutor Finder)

## Project overview

JAC-OFT is a tutoring marketplace for John Abbott College students and tutors.
It helps students discover tutors by subject, tutoring format, hourly cost, and
ratings, then request a session at a convenient time. Tutors can publish
subjects and availability, manage their open slots, and accept or cancel
booking requests. The project brings the search, scheduling, and account
management workflows together in one place, reducing the need to coordinate
between separate listings or messages.

The frontend is built with React and Vite, while the API uses Express and
MongoDB. The app is mainly intended as a practical demo of a campus tutoring
service, for example for students and tutors trying the scheduling workflow or
for developers learning how the React, API, and database layers work together.

## Purpose and context

JAC-OFT started as a hackathon project to address the challenge of finding
qualified, affordable tutoring help and making tutoring availability easier to
manage. It was created for the John Abbott College community and is designed
around the needs of both sides of a tutoring relationship:

- **Students** can browse tutor profiles, filter and sort results, receive
  recommendations, rate tutors, and track their appointments.
- **Tutors** can create an account, describe their subjects and teaching
  format, post availability slots, and review bookings.

The project also works as a full-stack prototype: it demonstrates user roles,
MongoDB-backed profiles and sessions, online and in-person booking, local
application routing, and an AI-assisted recommendation flow.

See the [Devpost project](https://devpost.com/software/jac-oft#updates) for the
original hackathon submission and its updates. The team applied for the Best
MongoDB App and Most Creative Domain Name challenges.

## Other details

- Accounts can be created for a student role, a tutor role, or both roles.
- Tutor searches can be filtered by subject, online or in-person format, and
  maximum hourly cost.
- Booking requests remain pending until a tutor accepts them. Tutors can also
  create open availability slots that students may claim.
- When `GEMINI_API_KEY` is configured, Gemini can recommend tutors based on a
  student's subject, budget, and format preferences. A local recommendation
  fallback is used when Gemini is unavailable or not configured.
- The repository includes an empty-database seed flow for sample tutor accounts
  and a VS Code dev container with Node.js and MongoDB.
- This project is a hackathon and demonstration application, not a production
  service.

This project is intended for demos, not production use. Use sample data and
avoid real passwords or sensitive information.

## Setup

Use Node.js 20 or newer and a running MongoDB server. Install dependencies with
`npm install`, then set `MONGO_HOST`, `MONGO_USER`, and `MONGO_PWD` for your
MongoDB instance. `MONGO_DB` is optional and defaults to `tutors`. For example,
in PowerShell:

```powershell
$env:MONGO_HOST = "localhost:27017"
$env:MONGO_USER = "your_mongo_user"
$env:MONGO_PWD = "your_mongo_password"
$env:MONGO_DB = "tutors"
npm run server
```

Open http://localhost:3000. `npm run server` builds the frontend and starts the
API with automatic restarts when server files change. Use `npm start` to build
and start without automatic restarts, and set `PORT` to use a different port.

For frontend development, start `npm run server` in one terminal and
`npm run dev` in another, then open the Vite URL shown in the terminal for
frontend updates.
Vite proxies API requests to port 3000; set `API_PROXY_TARGET` if the API uses
a different address.

Run `npm test` to build the frontend and check page and API routing.

On an empty database, the app adds sample tutor accounts. Existing records are
preserved when the server restarts.

### Dev container

Alternatively, open the repository in a VS Code dev container to run Node.js
and MongoDB together. Inside the container, run `npm install` and
`npm run server`, then open port 3000. MongoDB data persists in the
`mongodb-data` Docker volume.

## Tutor recommender

Set `GEMINI_API_KEY` before starting the server to enable Gemini recommendations.
Without a key, or when Gemini is unavailable, the chat uses local recommendations.
Tutor catalog data and the student's message are sent to Gemini when enabled.
