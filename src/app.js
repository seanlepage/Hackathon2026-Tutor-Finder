import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import studentRouter from "./router.js";
import eventsRouter from "./events.router.js";

const app = express();
const frontendDir = fileURLToPath(new URL("../dist/", import.meta.url));

app.use(express.json());
app.use(express.static(frontendDir));
app.use("/students", studentRouter);
app.use("/events", eventsRouter);

app.get(
	[
		"/find-tutor.html",
		"/account.html",
		"/sign-in.html",
		"/sign-up.html",
		"/book-event.html",
		"/create-event.html",
	],
	(req, res) => res.sendFile(path.join(frontendDir, "index.html")),
);

app.use((req, res) => {
	res.status(404).json({ message: "Resource not found" });
});

export default app;
