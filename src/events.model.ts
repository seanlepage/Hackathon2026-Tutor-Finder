/**
 * Model for scheduled tutoring events.
 * Each event links exactly one tutor to one student.
 */
import { Collection, ObjectId, MongoClient, MongoError } from "mongodb";

let eventsCollection: Collection<Event> | undefined;
let schedulerClient: MongoClient;

// ─── Types ────────────────────────────────────────────────────────────────────

export type EventStatus = "pending" | "confirmed" | "cancelled";
export type EventLocation = "online" | "inperson";

/**
 * A single tutoring session between one tutor and one student.
 */
export interface Event {
	_id?: ObjectId;

	/** ObjectId of the user with role "Tutor" */
	tutorId: ObjectId;

	/** ObjectId of the user with role "Student" */
	studentId: ObjectId;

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

	/** Current status of the event */
	status: EventStatus;

	/** ISO 8601 datetime string — set automatically on creation */
	createdAt: string;
}

/**
 * Lightweight version returned in list views.
 */
export interface EventSummary {
	_id?: ObjectId;
	tutorId: ObjectId;
	studentId: ObjectId;
	subject: string;
	startTime: string;
	endTime: string;
	location: EventLocation;
	status: EventStatus;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalizeStatus(value: unknown): EventStatus {
	if (value === "confirmed" || value === "cancelled") {
		return value;
	}
	return "pending";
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
		studentId: normalizeObjectId(raw.studentId) ?? new ObjectId(),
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
 * Initializes the MongoDB connection for the scheduler.
 * Uses the same environment variables as the student model,
 * but targets the "events" collection.
 */
export async function initSchedulerDB(): Promise<void> {
	try {
		const url = `mongodb://${process.env.MONGO_USER}:${process.env.MONGO_PWD}@${process.env.MONGO_HOST}/`;

		if (!schedulerClient) {
			schedulerClient = new MongoClient(url, {
				serverSelectionTimeoutMS: 5000,
			});
			await schedulerClient.connect();
			console.log("Scheduler: Connected to MongoDB");
		}

		const db = schedulerClient.db(process.env.MONGO_DB || "tutors");

		const collections = await db.listCollections().toArray();
		const collectionNames = collections.map((col) => col.name);

		if (!collectionNames.includes("events")) {
			console.log('Scheduler: Creating "events" collection...');
			await db.createCollection("events");
		}

		eventsCollection = db.collection("events");

		// Index for fast lookups by tutor or student
		await eventsCollection.createIndex({ tutorId: 1 });
		await eventsCollection.createIndex({ studentId: 1 });
		// Index for sorting / filtering by time
		await eventsCollection.createIndex({ startTime: 1 });

		console.log("Scheduler: Events collection ready");
	} catch (err) {
		if (err instanceof MongoError) {
			console.error("Scheduler: MongoDB connection failed:", err.message);
		} else {
			console.error("Scheduler: Unexpected error:", err);
		}
		throw err;
	}
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

/**
 * Returns all events in the collection.
 */
export async function getAllEvents(): Promise<Event[]> {
	if (!eventsCollection) {
		throw new Error(
			"Scheduler DB not initialized. Call initSchedulerDB() first.",
		);
	}
	return await eventsCollection.find().sort({ startTime: 1 }).toArray();
}

/**
 * Returns all events for a specific tutor, sorted by start time.
 */
export async function getEventsByTutor(tutorId: string): Promise<Event[]> {
	if (!eventsCollection) {
		throw new Error(
			"Scheduler DB not initialized. Call initSchedulerDB() first.",
		);
	}
	return await eventsCollection
		.find({ tutorId: new ObjectId(tutorId) })
		.sort({ startTime: 1 })
		.toArray();
}

/**
 * Returns all events for a specific student, sorted by start time.
 */
export async function getEventsByStudent(studentId: string): Promise<Event[]> {
	if (!eventsCollection) {
		throw new Error(
			"Scheduler DB not initialized. Call initSchedulerDB() first.",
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
			"Scheduler DB not initialized. Call initSchedulerDB() first.",
		);
	}
	return await eventsCollection.findOne({ _id: new ObjectId(id) });
}

/**
 * Creates a new event.
 * @param data - Event fields (without _id or createdAt — those are set here).
 */
export async function createEvent(
	data: Omit<Event, "_id" | "createdAt">,
): Promise<Event> {
	if (!eventsCollection) {
		throw new Error(
			"Scheduler DB not initialized. Call initSchedulerDB() first.",
		);
	}

	const newEvent: Event = normalizeEvent({
		...data,
		createdAt: new Date().toISOString(),
	});

	const result = await eventsCollection.insertOne(newEvent);
	return { ...newEvent, _id: result.insertedId };
}

/**
 * Updates an existing event by ID.
 * Only the fields provided in `data` are changed.
 */
export async function updateEvent(
	id: string,
	data: Partial<Omit<Event, "_id" | "createdAt">>,
): Promise<Event | null> {
	if (!eventsCollection) {
		throw new Error(
			"Scheduler DB not initialized. Call initSchedulerDB() first.",
		);
	}

	const result = await eventsCollection.findOneAndUpdate(
		{ _id: new ObjectId(id) },
		{ $set: data },
		{ returnDocument: "after" },
	);

	return result.value ?? null;
}

/**
 * Updates the status of an event (pending → confirmed → cancelled).
 */
export async function updateEventStatus(
	id: string,
	status: EventStatus,
): Promise<Event | null> {
	return updateEvent(id, { status });
}

/**
 * Deletes an event by ID.
 * @returns true if deleted, false if not found.
 */
export async function deleteEvent(id: string): Promise<boolean> {
	if (!eventsCollection) {
		throw new Error(
			"Scheduler DB not initialized. Call initSchedulerDB() first.",
		);
	}

	const result = await eventsCollection.deleteOne({ _id: new ObjectId(id) });
	return result.deletedCount === 1;
}
