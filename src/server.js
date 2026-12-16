import app from "./app.js";
import { initDB } from "./model.js";
import { initEventsDB } from "./events.model.js";

const port = process.env.PORT || 3000;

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
