/**
 * Model for scheduled tutoring events.
 * Tutors create availability slots; students can also book directly.
 */
import { Collection, ObjectId, MongoClient, MongoError } from "mongodb";

let eventsCollection: Collection<Event> | undefined;
let schedulerClient: MongoClient;

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * available   — tutor posted the slot, open for students to claim
 * pending     — student requested a direct booking, waiting for tutor confirmation
 * unavailable — a student has booked or claimed the slot
 * cancelled   — tutor cancelled the slot
 */
export type EventStatus = "available" | "pending" | "unavailable" | "cancelled";
export type EventLocation = "online" | "inperson";

export interface Event {
	_id?: ObjectId;
	tutorId: ObjectId;
	studentId: ObjectId | null;
	subject: string;
	startTime: string;
	endTime: string;
	location: EventLocation;
	notes: string;
	status: EventStatus;
	createdAt: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalizeStatus(value: unknown): EventStatus {
	if (value === "pending" || value === "unavailable" || value === "cancelled")
		return value;
	return "available";
}

function normalizeLocation(value: unknown): EventLocation {
	if (value === "inperson") return "inperson";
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
		studentId: normalizeObjectId(raw.studentId),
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

export async function getAllEvents(): Promise<Event[]> {
	if (!eventsCollection) throw new Error("Events DB not initialized.");
	return await eventsCollection.find().sort({ startTime: 1 }).toArray();
}

export async function getAvailableEvents(): Promise<Event[]> {
	if (!eventsCollection) throw new Error("Events DB not initialized.");
	return await eventsCollection
		.find({ status: "available" })
		.sort({ startTime: 1 })
		.toArray();
}

export async function getEventsByTutor(tutorId: string): Promise<Event[]> {
	if (!eventsCollection) throw new Error("Events DB not initialized.");
	return await eventsCollection
		.find({ tutorId: new ObjectId(tutorId) })
		.sort({ startTime: 1 })
		.toArray();
}

export async function getEventsByStudent(studentId: string): Promise<Event[]> {
	if (!eventsCollection) throw new Error("Events DB not initialized.");
	return await eventsCollection
		.find({ studentId: new ObjectId(studentId) })
		.sort({ startTime: 1 })
		.toArray();
}

export async function getEventById(id: string): Promise<Event | null> {
	if (!eventsCollection) throw new Error("Events DB not initialized.");
	return await eventsCollection.findOne({ _id: new ObjectId(id) });
}

/**
 * Tutor creates an availability slot.
 * studentId is null, status is "available".
 */
export async function createEvent(
	data: Omit<Event, "_id" | "createdAt" | "studentId" | "status">,
): Promise<Event> {
	if (!eventsCollection) throw new Error("Events DB not initialized.");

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
 * Student books a session directly with a tutor.
 * Creates the event as "pending" with the studentId already set.
 */
export async function bookEvent(
	data: Omit<Event, "_id" | "createdAt" | "status">,
): Promise<Event> {
	if (!eventsCollection) throw new Error("Events DB not initialized.");

	const newEvent: Event = normalizeEvent({
		...data,
		status: "pending",
		createdAt: new Date().toISOString(),
	});

	const result = await eventsCollection.insertOne(newEvent);
	return { ...newEvent, _id: result.insertedId };
}

/**
 * Student claims an existing available slot.
 * Sets studentId and flips status to "unavailable".
 */
export async function claimEvent(
	eventId: string,
	studentId: string,
): Promise<Event | null> {
	if (!eventsCollection) throw new Error("Events DB not initialized.");

	const result = await eventsCollection.findOneAndUpdate(
		{ _id: new ObjectId(eventId), status: "available" },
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
 * Tutor accepts a pending direct booking request.
 */
export async function acceptEvent(
	eventId: string,
	tutorId: string,
): Promise<Event | null> {
	if (!eventsCollection) throw new Error("Events DB not initialized.");

	const result = await eventsCollection.findOneAndUpdate(
		{
			_id: new ObjectId(eventId),
			tutorId: new ObjectId(tutorId),
			status: "pending",
		},
		{
			$set: {
				status: "unavailable",
			},
		},
		{ returnDocument: "after" },
	);

	return result.value ?? null;
}

/**
 * Cancels a slot. Clears studentId if one was set.
 */
export async function cancelEvent(id: string): Promise<Event | null> {
	if (!eventsCollection) throw new Error("Events DB not initialized.");

	const result = await eventsCollection.findOneAndUpdate(
		{ _id: new ObjectId(id) },
		{ $set: { status: "cancelled", studentId: null } },
		{ returnDocument: "after" },
	);

	return result.value ?? null;
}

/**
 * Updates fields on an available slot (tutor editing).
 */
export async function updateEvent(
	id: string,
	data: Partial<Omit<Event, "_id" | "createdAt" | "studentId" | "status">>,
): Promise<Event | null> {
	if (!eventsCollection) throw new Error("Events DB not initialized.");

	const result = await eventsCollection.findOneAndUpdate(
		{ _id: new ObjectId(id), status: "available" },
		{ $set: data },
		{ returnDocument: "after" },
	);

	return result.value ?? null;
}

export async function deleteEvent(id: string): Promise<boolean> {
	if (!eventsCollection) throw new Error("Events DB not initialized.");
	const result = await eventsCollection.deleteOne({ _id: new ObjectId(id) });
	return result.deletedCount === 1;
}
