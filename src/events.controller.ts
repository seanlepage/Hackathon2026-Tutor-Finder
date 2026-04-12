import { Request, Response } from "express";
import { ObjectId } from "mongodb";
import {
	getAllEvents,
	getAvailableEvents,
	getEventsByTutor,
	getEventsByStudent,
	getEventById,
	createEvent,
	claimEvent,
	cancelEvent,
	updateEvent,
	deleteEvent,
	EventLocation,
} from "./events.model";

// ─── Helpers ──────────────────────────────────────────────────────────────────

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

	if ("notes" in body && typeof body.notes !== "string") {
		return { isValid: false, message: "notes must be a string" };
	}

	return { isValid: true };
}

// ─── Handlers ─────────────────────────────────────────────────────────────────

/**
 * GET /events
 * - No query params → all events
 * - ?available=true → only available slots (for students browsing)
 * - ?tutorId=...    → all slots for a tutor
 * - ?studentId=...  → all claimed slots for a student
 */
export const getEvents = async (req: Request, res: Response) => {
	try {
		const { tutorId, studentId, available } = req.query;

		if (available === "true") {
			const events = await getAvailableEvents();
			return res.status(200).json({ success: true, events });
		}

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
 * Tutor creates a new availability slot.
 * studentId and status are set automatically — do not pass them in the body.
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
			subject: (body.subject as string).trim(),
			startTime: body.startTime as string,
			endTime: body.endTime as string,
			location: body.location as EventLocation,
			notes: typeof body.notes === "string" ? body.notes.trim() : "",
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
 * POST /events/:id/claim
 * Student claims an available slot.
 * Body: { studentId: string }
 */
export const claimEventHandler = async (req: Request, res: Response) => {
	const { id } = req.params;
	const { studentId } = req.body;

	if (!ObjectId.isValid(id)) {
		return res
			.status(400)
			.json({ success: false, message: "Invalid event ID format" });
	}

	if (!studentId || !ObjectId.isValid(studentId)) {
		return res
			.status(400)
			.json({
				success: false,
				message: "studentId must be a valid ObjectId",
			});
	}

	try {
		const event = await claimEvent(id, studentId);
		if (!event) {
			return res.status(409).json({
				success: false,
				message: "Slot is no longer available",
			});
		}
		return res.status(200).json({ success: true, event });
	} catch (error) {
		console.error("Error claiming event:", error);
		return res
			.status(500)
			.json({ success: false, message: "Internal server error" });
	}
};

/**
 * POST /events/:id/cancel
 * Tutor cancels a slot. Clears studentId if one was set.
 */
export const cancelEventHandler = async (req: Request, res: Response) => {
	const { id } = req.params;

	if (!ObjectId.isValid(id)) {
		return res
			.status(400)
			.json({ success: false, message: "Invalid event ID format" });
	}

	try {
		const event = await cancelEvent(id);
		if (!event) {
			return res
				.status(404)
				.json({ success: false, message: "Event not found" });
		}
		return res.status(200).json({ success: true, event });
	} catch (error) {
		console.error("Error cancelling event:", error);
		return res
			.status(500)
			.json({ success: false, message: "Internal server error" });
	}
};

/**
 * PUT /events/:id
 * Tutor updates an available slot's fields.
 * Only works if the slot is still available (not yet claimed).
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
			return res.status(404).json({
				success: false,
				message: "Event not found or already claimed",
			});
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
