/**
 * Model for scheduled tutoring events.
 * Tutors create availability slots; students can also book directly.
 */
import { ObjectId, MongoClient, MongoError } from "mongodb";

let eventsCollection;
let schedulerClient;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalizeStatus(value) {
	if (value === "pending" || value === "unavailable" || value === "cancelled")
		return value;
	return "available";
}

function normalizeLocation(value) {
	if (value === "inperson") return "inperson";
	return "online";
}

function normalizeString(value, fallback = "") {
	return typeof value === "string" ? value.trim() : fallback;
}

function normalizeObjectId(value) {
	if (value instanceof ObjectId) return value;
	if (typeof value === "string" && ObjectId.isValid(value)) {
		return new ObjectId(value);
	}
	return null;
}

function normalizeEvent(raw) {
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

export async function initEventsDB() {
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

export async function getAllEvents() {
	if (!eventsCollection) throw new Error("Events DB not initialized.");
	return await eventsCollection.find().sort({ startTime: 1 }).toArray();
}

export async function getAvailableEvents() {
	if (!eventsCollection) throw new Error("Events DB not initialized.");
	return await eventsCollection
		.find({ status: "available" })
		.sort({ startTime: 1 })
		.toArray();
}

export async function getEventsByTutor(tutorId) {
	if (!eventsCollection) throw new Error("Events DB not initialized.");
	return await eventsCollection
		.find({ tutorId: new ObjectId(tutorId) })
		.sort({ startTime: 1 })
		.toArray();
}

export async function getEventsByStudent(studentId) {
	if (!eventsCollection) throw new Error("Events DB not initialized.");
	return await eventsCollection
		.find({ studentId: new ObjectId(studentId) })
		.sort({ startTime: 1 })
		.toArray();
}

export async function getEventById(id) {
	if (!eventsCollection) throw new Error("Events DB not initialized.");
	return await eventsCollection.findOne({ _id: new ObjectId(id) });
}

/**
 * Tutor creates an availability slot.
 * studentId is null, status is "available".
 */
export async function createEvent(data) {
	if (!eventsCollection) throw new Error("Events DB not initialized.");

	const newEvent = normalizeEvent({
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
export async function bookEvent(data) {
	if (!eventsCollection) throw new Error("Events DB not initialized.");

	const newEvent = normalizeEvent({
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
export async function claimEvent(eventId, studentId) {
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
export async function acceptEvent(eventId, tutorId) {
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
export async function cancelEvent(id) {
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
export async function updateEvent(id, data) {
	if (!eventsCollection) throw new Error("Events DB not initialized.");

	const result = await eventsCollection.findOneAndUpdate(
		{ _id: new ObjectId(id), status: "available" },
		{ $set: data },
		{ returnDocument: "after" },
	);

	return result.value ?? null;
}

export async function deleteEvent(id) {
	if (!eventsCollection) throw new Error("Events DB not initialized.");
	const result = await eventsCollection.deleteOne({ _id: new ObjectId(id) });
	return result.deletedCount === 1;
}
