import { Router } from "express";
import {
	getEvents,
	getEvent,
	createEventHandler,
	updateEventHandler,
	updateEventStatusHandler,
	deleteEventHandler,
} from "./events.controller";

const eventsRouter: Router = Router();

// GET /events                → all events (supports ?tutorId= and ?studentId= filters)
// GET /events/:id            → single event
// POST /events               → create event
// PUT /events/:id            → update event fields
// PATCH /events/:id/status   → update status only
// DELETE /events/:id         → delete event

eventsRouter.get("/", getEvents);
eventsRouter.get("/:id", getEvent);
eventsRouter.post("/", createEventHandler);
eventsRouter.put("/:id", updateEventHandler);
eventsRouter.patch("/:id/status", updateEventStatusHandler);
eventsRouter.delete("/:id", deleteEventHandler);

export default eventsRouter;
