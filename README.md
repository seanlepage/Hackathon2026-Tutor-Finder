# JAC-OFT (Tutor Finder)

A tutoring site for finding tutors, requesting sessions, and managing availability.
The frontend uses React and Vite; the API uses Express and MongoDB.

JAC-OFT started as a hackathon project and has continued to evolve over time.
See the [Devpost project](https://devpost.com/software/jac-oft#updates) for its
original submission and updates.
During the hackathon, we applied for the Best MongoDB App and Most Creative
Domain Name challenges.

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
