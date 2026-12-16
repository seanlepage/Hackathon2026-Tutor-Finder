import express from "express";
import studentRouter from "./router.js";
import { initDB } from "./model.js";
import eventsRouter from "./events.router.js";
import { initEventsDB } from "./events.model.js";

const app = express();
const port = process.env.PORT || 3000;

// Middleware to parse incoming JSON requests
app.use(express.json());

// Serve frontend files from public/
app.use(express.static("public"));

/**
 * Indicate the router for the endpoint.
 */
app.use("/students", studentRouter);
app.use("/events", eventsRouter);

/**
 * handles undefined endpoint.
 */
app.use((req, res) => {
	res.status(404).json({ message: "Resource not found" });
});

/**
 * Starts the Express server and listens on the specified port only after DB is ready.
 */
async function startServer() {
	try {
		await initDB(); // Wait for MongoDB connection
		await initEventsDB();
		console.log(" Database initialized");
		app.listen(port, () => {
			//The server (app.listen) does not start until the DB connection is successful.
			console.log(`Server running at http://localhost:${port}/`);
		});
	} catch (err) {
		console.error(" Failed to start server:", err);
		process.exit(1); // Exit if DB fails
	}
}

startServer();
