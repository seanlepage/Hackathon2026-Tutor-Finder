import express from "express";
import studentRouter from "./router";
import { initDB } from "./model";

const app = express();
const port = 3000;

// Middleware to parse incoming JSON requests
app.use(express.json());

/**
 * Home route
 * Responds with a welcome message when the root URL is accessed.
 */
app.get("/", (req, res) => {
	res.status(200).json({ message: "Hello from the Students Server!" });
});

/**
 * Indicate the router for the endpoint.
 */
app.use("/students", studentRouter);

/**
 * handles undefined endpoint.
 */
app.use((req, res) => {
	res.status(404).json({ message: "Resource not found" });
});

/**
 * if there were multiple endpoints in the application.
 * you'd for example, if there was /classes
 * there would be a router to handle the endpoint and in the server.ts
 * app.use("/classes", classesRouter)
 */

/**
 * Starts the Express server and listens on the specified port only after DB is ready.
 */
async function startServer() {
	try {
		await initDB(); // Wait for MongoDB connection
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
