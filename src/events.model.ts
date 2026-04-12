/**
 * Model for scheduled tutoring events.
 * Tutors create availability slots; students claim them.
 */
import { Collection, ObjectId, MongoClient, MongoError } from "mongodb";

let eventsCollection: Collection<Event> | undefined;
let schedulerClient: MongoClient;

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * available   — tutor posted the slot, open for students to claim
 * unavailable — a student has claimed the slot
 * cancelled   — tutor cancelled the slot
 */
export type EventStatus = "available" | "unavailable" | "cancelled";
export type EventLocation = "online" | "inperson";

/**
 * A tutoring availability slot created by a tutor.
 * studentId is null until a student claims the slot.
 */
export interface Event {
	_id?: ObjectId;

	/** ObjectId of the user with role "Tutor" */
	tutorId: ObjectId;

	/**
	 * ObjectId of the user with role "Student".
	 * null when the slot is still available.
	 */
	studentId: ObjectId | null;

	/** Subject being tutored e.g. "Math", "English" */
	subject: string;

	/** ISO 8601 datetime string e.g. "2025-06-01T14:00:00Z" */
	startTime: string;

	/** ISO 8601 datetime string e.g. "2025-06-01T15:00:00Z" */
	endTime: string;

	/** Whether the session is online or in-person */
	location: EventLocation;

	/** Optional notes or description for the session */
	notes: string;

	/** Current status of the slot */
	status: EventStatus;

	/** ISO 8601 datetime string — set automatically on creation */
	createdAt: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalizeStatus(value: unknown): EventStatus {
	if (value === "unavailable" || value === "cancelled") {
		return value;
	}
	return "available";
}

function normalizeLocation(value: unknown): EventLocation {
	if (value === "inperson") {
		return "inperson";
	}
	return "online";
}

function normalizeString(value: unknown, fallback = ""): string {
	return typeof value === "string" ? value.trim() : fallback;
}

function normalizeObjectId(value: unknown): ObjectId | null {
	if (value instanceof ObjectId) return value;
	if (typeof value === "string" && ObjectId.isValid(value)) {
		return new ObjectId(value);
	}
	return null;
}

function normalizeEvent(raw: Partial<Event>): Event {
	return {
		_id: raw._id,
		tutorId: normalizeObjectId(raw.tutorId) ?? new ObjectId(),
		studentId: normalizeObjectId(raw.studentId), // null if not provided
		subject: normalizeString(raw.subject),
		startTime: normalizeString(raw.startTime),
		endTime: normalizeString(raw.endTime),
		location: normalizeLocation(raw.location),
		notes: normalizeString(raw.notes),
		status: normalizeStatus(raw.status),
		createdAt: normalizeString(raw.createdAt, new Date().toISOString()),
	};
}

// ─── DB Init ──────────────────────────────────────────────────────────────────

/**
 * Initializes the MongoDB connection for events.
 * Uses the same env variables as the student model,
 * targeting the "events" collection in the same DB.
 */
export async function initEventsDB(): Promise<void> {
	try {
		const url = `mongodb://${process.env.MONGO_USER}:${process.env.MONGO_PWD}@${process.env.MONGO_HOST}/`;

		if (!schedulerClient) {
			schedulerClient = new MongoClient(url, {
				serverSelectionTimeoutMS: 5000,
			});
			await schedulerClient.connect();
			console.log("Events: Connected to MongoDB");
		}

		const db = schedulerClient.db(process.env.MONGO_DB || "tutors");

		const collections = await db.listCollections().toArray();
		const collectionNames = collections.map((col) => col.name);

		if (!collectionNames.includes("events")) {
			console.log('Events: Creating "events" collection...');
			await db.createCollection("events");
		}

		eventsCollection = db.collection("events");

		await eventsCollection.createIndex({ tutorId: 1 });
		await eventsCollection.createIndex({ studentId: 1 });
		await eventsCollection.createIndex({ startTime: 1 });
		await eventsCollection.createIndex({ status: 1 });

		console.log("Events: Collection ready");
	} catch (err) {
		if (err instanceof MongoError) {
			console.error("Events: MongoDB connection failed:", err.message);
		} else {
			console.error("Events: Unexpected error:", err);
		}
		throw err;
	}
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

/**
 * Returns all events sorted by start time.
 */
export async function getAllEvents(): Promise<Event[]> {
	if (!eventsCollection) {
		throw new Error(
			"Events DB not initialized. Call initEventsDB() first.",
		);
	}
	return await eventsCollection.find().sort({ startTime: 1 }).toArray();
}

/**
 * Returns all available slots — shown to students browsing.
 */
export async function getAvailableEvents(): Promise<Event[]> {
	if (!eventsCollection) {
		throw new Error(
			"Events DB not initialized. Call initEventsDB() first.",
		);
	}
	return await eventsCollection
		.find({ status: "available" })
		.sort({ startTime: 1 })
		.toArray();
}

/**
 * Returns all slots created by a specific tutor.
 */
export async function getEventsByTutor(tutorId: string): Promise<Event[]> {
	if (!eventsCollection) {
		throw new Error(
			"Events DB not initialized. Call initEventsDB() first.",
		);
	}
	return await eventsCollection
		.find({ tutorId: new ObjectId(tutorId) })
		.sort({ startTime: 1 })
		.toArray();
}

/**
 * Returns all slots claimed by a specific student.
 */
export async function getEventsByStudent(studentId: string): Promise<Event[]> {
	if (!eventsCollection) {
		throw new Error(
			"Events DB not initialized. Call initEventsDB() first.",
		);
	}
	return await eventsCollection
		.find({ studentId: new ObjectId(studentId) })
		.sort({ startTime: 1 })
		.toArray();
}

/**
 * Returns a single event by ID.
 */
export async function getEventById(id: string): Promise<Event | null> {
	if (!eventsCollection) {
		throw new Error(
			"Events DB not initialized. Call initEventsDB() first.",
		);
	}
	return await eventsCollection.findOne({ _id: new ObjectId(id) });
}

/**
 * Creates a new availability slot.
 * studentId is always null on creation — filled when a student claims it.
 */
export async function createEvent(
	data: Omit<Event, "_id" | "createdAt" | "studentId" | "status">,
): Promise<Event> {
	if (!eventsCollection) {
		throw new Error(
			"Events DB not initialized. Call initEventsDB() first.",
		);
	}

	const newEvent: Event = normalizeEvent({
		...data,
		studentId: null,
		status: "available",
		createdAt: new Date().toISOString(),
	});

	const result = await eventsCollection.insertOne(newEvent);
	return { ...newEvent, _id: result.insertedId };
}

/**
 * Claims an available slot for a student.
 * Sets studentId and flips status to "unavailable".
 * Returns null if the slot doesn't exist or is already taken.
 */
export async function claimEvent(
	eventId: string,
	studentId: string,
): Promise<Event | null> {
	if (!eventsCollection) {
		throw new Error(
			"Events DB not initialized. Call initEventsDB() first.",
		);
	}

	const result = await eventsCollection.findOneAndUpdate(
		{ _id: new ObjectId(eventId), status: "available" }, // only claim if still available
		{
			$set: {
				studentId: new ObjectId(studentId),
				status: "unavailable",
			},
		},
		{ returnDocument: "after" },
	);

	return result.value ?? null;
}

/**
 * Cancels a slot — tutor only.
 * Clears studentId if one was set.
 */
export async function cancelEvent(id: string): Promise<Event | null> {
	if (!eventsCollection) {
		throw new Error(
			"Events DB not initialized. Call initEventsDB() first.",
		);
	}

	const result = await eventsCollection.findOneAndUpdate(
		{ _id: new ObjectId(id) },
		{
			$set: {
				status: "cancelled",
				studentId: null,
			},
		},
		{ returnDocument: "after" },
	);

	return result.value ?? null;
}

/**
 * Updates fields on an existing event (tutor editing their slot).
 * Only works on available slots — can't edit a claimed slot.
 */
export async function updateEvent(
	id: string,
	data: Partial<Omit<Event, "_id" | "createdAt" | "studentId" | "status">>,
): Promise<Event | null> {
	if (!eventsCollection) {
		throw new Error(
			"Events DB not initialized. Call initEventsDB() first.",
		);
	}

	const result = await eventsCollection.findOneAndUpdate(
		{ _id: new ObjectId(id), status: "available" },
		{ $set: data },
		{ returnDocument: "after" },
	);

	return result.value ?? null;
}

/**
 * Deletes an event by ID.
 * @returns true if deleted, false if not found.
 */
export async function deleteEvent(id: string): Promise<boolean> {
	if (!eventsCollection) {
		throw new Error(
			"Events DB not initialized. Call initEventsDB() first.",
		);
	}

	const result = await eventsCollection.deleteOne({ _id: new ObjectId(id) });
	return result.deletedCount === 1;
}
