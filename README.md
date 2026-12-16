# Tutor Finder

A tutoring site for finding tutors, requesting sessions, and managing availability.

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

Open http://localhost:3000. Set `PORT` to use a different port, or use
`npm start` to run without automatic restarts.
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
