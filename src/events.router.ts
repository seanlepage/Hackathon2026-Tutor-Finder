import { Router } from "express";
import {
	getEvents,
	getEvent,
	createEventHandler,
	claimEventHandler,
	acceptEventHandler,
	cancelEventHandler,
	updateEventHandler,
	deleteEventHandler,
} from "./events.controller";

const eventsRouter: Router = Router();

// GET  /events                 → all events (?available=true, ?tutorId=, ?studentId=)
// GET  /events/:id             → single event
// POST /events                 → create slot (tutor) OR book directly (student, pass studentId)
// POST /events/:id/claim       → student claims an existing available slot
// POST /events/:id/accept      → tutor accepts a pending direct booking
// POST /events/:id/cancel      → tutor cancels a slot
// PUT  /events/:id             → tutor edits an available slot
// DELETE /events/:id           → delete event

eventsRouter.get("/", getEvents);
eventsRouter.get("/:id", getEvent);
eventsRouter.post("/", createEventHandler);
eventsRouter.post("/:id/claim", claimEventHandler);
eventsRouter.post("/:id/accept", acceptEventHandler);
eventsRouter.post("/:id/cancel", cancelEventHandler);
eventsRouter.put("/:id", updateEventHandler);
eventsRouter.delete("/:id", deleteEventHandler);

export default eventsRouter;
