import { Request, Response } from "express";
import { ObjectId } from "mongodb";
import {
	getAllEvents,
	getEventsByTutor,
	getEventsByStudent,
	getEventById,
	createEvent,
	updateEvent,
	updateEventStatus,
	deleteEvent,
	EventStatus,
	EventLocation,
} from "./events.model";

const VALID_STATUSES = new Set<EventStatus>([
	"pending",
	"confirmed",
	"cancelled",
]);
const VALID_LOCATIONS = new Set<EventLocation>(["online", "inperson"]);

function isValidISODate(value: unknown): value is string {
	if (typeof value !== "string") return false;
	const d = new Date(value);
	return !isNaN(d.getTime());
}

function validateEventBody(
	body: Record<string, unknown>,
	isPartial: boolean,
): { isValid: boolean; message?: string } {
	if (!isPartial) {
		const required = [
			"tutorId",
			"studentId",
			"subject",
			"startTime",
			"endTime",
			"location",
		];
		for (const field of required) {
			if (!(field in body)) {
				return {
					isValid: false,
					message: `Missing required field: ${field}`,
				};
			}
		}
	}

	if ("tutorId" in body && !ObjectId.isValid(body.tutorId as string)) {
		return { isValid: false, message: "tutorId must be a valid ObjectId" };
	}

	if ("studentId" in body && !ObjectId.isValid(body.studentId as string)) {
		return {
			isValid: false,
			message: "studentId must be a valid ObjectId",
		};
	}

	if (
		"subject" in body &&
		(typeof body.subject !== "string" || body.subject.trim().length === 0)
	) {
		return {
			isValid: false,
			message: "subject must be a non-empty string",
		};
	}

	if ("startTime" in body && !isValidISODate(body.startTime)) {
		return {
			isValid: false,
			message: "startTime must be a valid ISO 8601 date string",
		};
	}

	if ("endTime" in body && !isValidISODate(body.endTime)) {
		return {
			isValid: false,
			message: "endTime must be a valid ISO 8601 date string",
		};
	}

	if ("startTime" in body && "endTime" in body) {
		const start = new Date(body.startTime as string);
		const end = new Date(body.endTime as string);
		if (end <= start) {
			return {
				isValid: false,
				message: "endTime must be after startTime",
			};
		}
	}

	if (
		"location" in body &&
		!VALID_LOCATIONS.has(body.location as EventLocation)
	) {
		return {
			isValid: false,
			message: 'location must be "online" or "inperson"',
		};
	}

	if ("status" in body && !VALID_STATUSES.has(body.status as EventStatus)) {
		return {
			isValid: false,
			message: 'status must be "pending", "confirmed", or "cancelled"',
		};
	}

	if ("notes" in body && typeof body.notes !== "string") {
		return { isValid: false, message: "notes must be a string" };
	}

	return { isValid: true };
}

// ─── Handlers ─────────────────────────────────────────────────────────────────

/**
 * GET /events
 * Returns all events, or filtered by ?tutorId= or ?studentId=
 */
export const getEvents = async (req: Request, res: Response) => {
	try {
		const { tutorId, studentId } = req.query;

		if (tutorId) {
			if (!ObjectId.isValid(tutorId as string)) {
				return res
					.status(400)
					.json({ success: false, message: "Invalid tutorId" });
			}
			const events = await getEventsByTutor(tutorId as string);
			return res.status(200).json({ success: true, events });
		}

		if (studentId) {
			if (!ObjectId.isValid(studentId as string)) {
				return res
					.status(400)
					.json({ success: false, message: "Invalid studentId" });
			}
			const events = await getEventsByStudent(studentId as string);
			return res.status(200).json({ success: true, events });
		}

		const events = await getAllEvents();
		return res.status(200).json({ success: true, events });
	} catch (error) {
		console.error("Error fetching events:", error);
		return res
			.status(500)
			.json({ success: false, message: "Internal server error" });
	}
};

/**
 * GET /events/:id
 * Returns a single event by ID.
 */
export const getEvent = async (req: Request, res: Response) => {
	const { id } = req.params;

	if (!ObjectId.isValid(id)) {
		return res
			.status(400)
			.json({ success: false, message: "Invalid event ID format" });
	}

	try {
		const event = await getEventById(id);
		if (!event) {
			return res
				.status(404)
				.json({ success: false, message: "Event not found" });
		}
		return res.status(200).json({ success: true, event });
	} catch (error) {
		console.error("Error fetching event:", error);
		return res
			.status(500)
			.json({ success: false, message: "Internal server error" });
	}
};

/**
 * POST /events
 * Creates a new tutoring event.
 */
export const createEventHandler = async (req: Request, res: Response) => {
	const body = req.body as Record<string, unknown>;
	const validation = validateEventBody(body, false);

	if (!validation.isValid) {
		return res
			.status(400)
			.json({ success: false, message: validation.message });
	}

	try {
		const event = await createEvent({
			tutorId: new ObjectId(body.tutorId as string),
			studentId: new ObjectId(body.studentId as string),
			subject: (body.subject as string).trim(),
			startTime: body.startTime as string,
			endTime: body.endTime as string,
			location: body.location as EventLocation,
			notes: typeof body.notes === "string" ? body.notes.trim() : "",
			status: VALID_STATUSES.has(body.status as EventStatus)
				? (body.status as EventStatus)
				: "pending",
		});

		return res.status(201).json({ success: true, event });
	} catch (error) {
		console.error("Error creating event:", error);
		return res
			.status(500)
			.json({ success: false, message: "Internal server error" });
	}
};

/**
 * PUT /events/:id
 * Updates any fields on an existing event.
 */
export const updateEventHandler = async (req: Request, res: Response) => {
	const { id } = req.params;
	const body = req.body as Record<string, unknown>;

	if (!ObjectId.isValid(id)) {
		return res
			.status(400)
			.json({ success: false, message: "Invalid event ID format" });
	}

	const validation = validateEventBody(body, true);
	if (!validation.isValid) {
		return res
			.status(400)
			.json({ success: false, message: validation.message });
	}

	try {
		const updated = await updateEvent(id, body);
		if (!updated) {
			return res
				.status(404)
				.json({ success: false, message: "Event not found" });
		}
		return res.status(200).json({ success: true, event: updated });
	} catch (error) {
		console.error("Error updating event:", error);
		return res
			.status(500)
			.json({ success: false, message: "Internal server error" });
	}
};

/**
 * PATCH /events/:id/status
 * Shortcut to update only the status of an event.
 * Body: { "status": "confirmed" | "cancelled" | "pending" }
 */
export const updateEventStatusHandler = async (req: Request, res: Response) => {
	const { id } = req.params;
	const { status } = req.body;

	if (!ObjectId.isValid(id)) {
		return res
			.status(400)
			.json({ success: false, message: "Invalid event ID format" });
	}

	if (!VALID_STATUSES.has(status)) {
		return res.status(400).json({
			success: false,
			message: 'status must be "pending", "confirmed", or "cancelled"',
		});
	}

	try {
		const updated = await updateEventStatus(id, status);
		if (!updated) {
			return res
				.status(404)
				.json({ success: false, message: "Event not found" });
		}
		return res.status(200).json({ success: true, event: updated });
	} catch (error) {
		console.error("Error updating event status:", error);
		return res
			.status(500)
			.json({ success: false, message: "Internal server error" });
	}
};

/**
 * DELETE /events/:id
 * Deletes an event by ID.
 */
export const deleteEventHandler = async (req: Request, res: Response) => {
	const { id } = req.params;

	if (!ObjectId.isValid(id)) {
		return res
			.status(400)
			.json({ success: false, message: "Invalid event ID format" });
	}

	try {
		const deleted = await deleteEvent(id);
		if (!deleted) {
			return res
				.status(404)
				.json({ success: false, message: "Event not found" });
		}
		return res
			.status(200)
			.json({ success: true, message: "Event deleted successfully" });
	} catch (error) {
		console.error("Error deleting event:", error);
		return res
			.status(500)
			.json({ success: false, message: "Internal server error" });
	}
};
