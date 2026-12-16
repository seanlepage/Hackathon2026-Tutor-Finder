import { ObjectId, MongoClient, MongoError } from "mongodb";

let studentsCollection;
let client;

const seedTutors = [
	{
		name: "Olivia Chen",
		subject: "math",
		type: "both",
		cost: 40,
		rating: 4.7,
		ratingCount: 23,
	},
	{
		name: "James Wilson",
		subject: "science",
		type: "inperson",
		cost: 50,
		rating: 4.5,
		ratingCount: 18,
	},
	{
		name: "Sophia Martinez",
		subject: "english",
		type: "online",
		cost: 28,
		rating: 4.8,
		ratingCount: 31,
	},
	{
		name: "Benjamin Lee",
		subject: "math",
		type: "inperson",
		cost: 60,
		rating: 4.2,
		ratingCount: 11,
	},
	{
		name: "Isabella Thompson",
		subject: "science",
		type: "both",
		cost: 35,
		rating: 4.6,
		ratingCount: 19,
	},
	{
		name: "Lucas Anderson",
		subject: "english",
		type: "inperson",
		cost: 45,
		rating: 4.3,
		ratingCount: 14,
	},
	{
		name: "Emma White",
		subject: "math",
		type: "online",
		cost: 32,
		rating: 4.9,
		ratingCount: 27,
	},
	{
		name: "Mason Harris",
		subject: "science",
		type: "inperson",
		cost: 55,
		rating: 4.1,
		ratingCount: 9,
	},
	{
		name: "Amelia Clark",
		subject: "english",
		type: "online",
		cost: 30,
		rating: 4.7,
		ratingCount: 22,
	},
	{
		name: "Henry Lewis",
		subject: "math",
		type: "inperson",
		cost: 65,
		rating: 4.0,
		ratingCount: 7,
	},
	{
		name: "Charlotte Walker",
		subject: "science",
		type: "online",
		cost: 38,
		rating: 4.4,
		ratingCount: 16,
	},
	{
		name: "Daniel Hall",
		subject: "english",
		type: "inperson",
		cost: 42,
		rating: 4.3,
		ratingCount: 13,
	},
	{
		name: "Harper Young",
		subject: "math",
		type: "online",
		cost: 33,
		rating: 4.8,
		ratingCount: 24,
	},
	{
		name: "Matthew King",
		subject: "science",
		type: "inperson",
		cost: 58,
		rating: 4.2,
		ratingCount: 10,
	},
	{
		name: "Evelyn Scott",
		subject: "english",
		type: "online",
		cost: 29,
		rating: 4.6,
		ratingCount: 20,
	},
	{
		name: "Sebastian Adams",
		subject: "math",
		type: "inperson",
		cost: 70,
		rating: 3.9,
		ratingCount: 6,
	},
	{
		name: "Abigail Baker",
		subject: "science",
		type: "online",
		cost: 36,
		rating: 4.5,
		ratingCount: 17,
	},
	{
		name: "Jack Nelson",
		subject: "english",
		type: "inperson",
		cost: 40,
		rating: 4.1,
		ratingCount: 12,
	},
	{
		name: "Ella Carter",
		subject: "math",
		type: "online",
		cost: 31,
		rating: 4.7,
		ratingCount: 21,
	},
	{
		name: "David Mitchell",
		subject: "science",
		type: "inperson",
		cost: 62,
		rating: 4.0,
		ratingCount: 8,
	},
	{
		name: "Grace Perez",
		subject: "english",
		type: "online",
		cost: 27,
		rating: 4.9,
		ratingCount: 29,
	},
	{
		name: "Logan Roberts",
		subject: "math",
		type: "inperson",
		cost: 68,
		rating: 3.8,
		ratingCount: 5,
	},
	{
		name: "Lily Turner",
		subject: "science",
		type: "online",
		cost: 34,
		rating: 4.6,
		ratingCount: 18,
	},
	{
		name: "Owen Phillips",
		subject: "english",
		type: "inperson",
		cost: 44,
		rating: 4.2,
		ratingCount: 15,
	},
	{
		name: "Zoe Campbell",
		subject: "math",
		type: "online",
		cost: 29,
		rating: 4.8,
		ratingCount: 26,
	},
];

export const database = seedTutors.map((t) => {
	const [firstName, lastName] = t.name.split(" ");
	const isOnline = t.type === "online" || t.type === "both";
	const isInPerson = t.type === "inperson" || t.type === "both";

	return {
		_id: new ObjectId(),
		roles: ["Tutor"],
		firstName,
		lastName,
		email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.edu`,
		passwordHash: `hash_${firstName.toLowerCase()}`,
		program: "General Tutoring",
		tutorIds: [],
		studentIds: [],
		subjects: [t.subject],
		inPerson: isInPerson,
		online: isOnline,
		hourlyRate: t.cost,
		rating: t.rating,
		ratingCount: t.ratingCount,
		ratedTutorIds: [],
	};
});

function uniqueIds(ids) {
	const byHex = new Map();
	for (const id of ids) {
		byHex.set(id.toHexString(), id);
	}
	return Array.from(byHex.values());
}

function idDiff(nextIds, prevIds) {
	const prevSet = new Set(prevIds.map((id) => id.toHexString()));
	return nextIds.filter((id) => !prevSet.has(id.toHexString()));
}

async function syncStudentRelations(currentId, previous, next) {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}

	const currentHex = currentId.toHexString();

	const prevTutorIds = uniqueIds(previous?.tutorIds ?? []).filter(
		(id) => id.toHexString() !== currentHex,
	);
	const nextTutorIds = uniqueIds(next.tutorIds ?? []).filter(
		(id) => id.toHexString() !== currentHex,
	);

	const prevStudentIds = uniqueIds(previous?.studentIds ?? []).filter(
		(id) => id.toHexString() !== currentHex,
	);
	const nextStudentIds = uniqueIds(next.studentIds ?? []).filter(
		(id) => id.toHexString() !== currentHex,
	);

	const tutorsToAdd = idDiff(nextTutorIds, prevTutorIds);
	const tutorsToRemove = idDiff(prevTutorIds, nextTutorIds);
	const studentsToAdd = idDiff(nextStudentIds, prevStudentIds);
	const studentsToRemove = idDiff(prevStudentIds, nextStudentIds);

	if (tutorsToAdd.length > 0) {
		await studentsCollection.updateMany(
			{ _id: { $in: tutorsToAdd } },
			{ $addToSet: { studentIds: currentId } },
		);
	}

	if (tutorsToRemove.length > 0) {
		await studentsCollection.updateMany(
			{ _id: { $in: tutorsToRemove } },
			{ $pull: { studentIds: currentId } },
		);
	}

	if (studentsToAdd.length > 0) {
		await studentsCollection.updateMany(
			{ _id: { $in: studentsToAdd } },
			{ $addToSet: { tutorIds: currentId } },
		);
	}

	if (studentsToRemove.length > 0) {
		await studentsCollection.updateMany(
			{ _id: { $in: studentsToRemove } },
			{ $pull: { tutorIds: currentId } },
		);
	}

	// Keep the current record normalized as well.
	await studentsCollection.updateOne(
		{ _id: currentId },
		{
			$set: {
				tutorIds: nextTutorIds,
				studentIds: nextStudentIds,
			},
		},
	);
}

async function removeAllRelationsForStudent(currentId) {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}

	await studentsCollection.updateMany(
		{},
		{
			$pull: {
				tutorIds: currentId,
				studentIds: currentId,
				ratedTutorIds: currentId,
			},
		},
	);
}

function toProfile(student) {
	const normalized = normalizeStudentDocument(student);

	return {
		_id: normalized._id,
		roles: normalized.roles,
		firstName: normalized.firstName,
		lastName: normalized.lastName,
		email: normalized.email,
		program: normalized.program,
		subjects: normalized.subjects,
		inPerson: normalized.inPerson,
		online: normalized.online,
		hourlyRate: normalized.hourlyRate,
		rating: normalized.rating,
		ratingCount: normalized.ratingCount,
	};
}

function normalizeRoles(value) {
	if (!Array.isArray(value)) {
		return ["Student"];
	}

	const roles = value.filter(
		(role) => role === "Tutor" || role === "Student",
	);

	if (roles.length === 0) {
		return ["Student"];
	}

	return [...new Set(roles)];
}

function normalizeStudentDocument(raw) {
	const tutorIds = normalizeObjectIdArray(raw.tutorIds);
	const studentIds = normalizeObjectIdArray(raw.studentIds);
	const ratedTutorIds = normalizeObjectIdArray(raw.ratedTutorIds);

	return {
		_id: raw._id,
		roles: normalizeRoles(raw.roles),
		firstName:
			typeof raw.firstName === "string"
				? raw.firstName
				: typeof raw.name === "string"
					? raw.name
					: "",
		lastName: typeof raw.lastName === "string" ? raw.lastName : "",
		email: typeof raw.email === "string" ? raw.email : "",
		passwordHash:
			typeof raw.passwordHash === "string" ? raw.passwordHash : "",
		program: typeof raw.program === "string" ? raw.program : "",
		tutorIds,
		studentIds,
		subjects: normalizeSubjects(raw.subjects),
		inPerson: normalizeBoolean(raw.inPerson),
		online: normalizeBoolean(raw.online),
		hourlyRate: normalizeHourlyRate(raw.hourlyRate),
		rating: normalizeRating(raw.rating),
		ratingCount: normalizeRatingCount(raw.ratingCount),
		ratedTutorIds,
	};
}

function normalizeSubjects(value) {
	if (!Array.isArray(value)) {
		return [];
	}

	return value
		.filter((v) => typeof v === "string")
		.map((subject) => subject.trim())
		.filter((subject) => subject.length > 0);
}

function normalizeBoolean(value) {
	return typeof value === "boolean" ? value : false;
}

function normalizeHourlyRate(value) {
	if (typeof value !== "number" || Number.isNaN(value) || value < 0) {
		return 0;
	}

	return value;
}

function normalizeRating(value) {
	if (typeof value !== "number" || Number.isNaN(value) || value < 0) {
		return 0;
	}

	return value;
}

function normalizeRatingCount(value) {
	if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
		return 0;
	}

	return value;
}

function normalizeObjectIdArray(value) {
	if (!Array.isArray(value)) {
		return [];
	}

	const normalized = [];
	for (const item of value) {
		if (item instanceof ObjectId) {
			normalized.push(item);
			continue;
		}

		if (typeof item === "string" && ObjectId.isValid(item)) {
			normalized.push(new ObjectId(item));
		}
	}

	return uniqueIds(normalized);
}

async function getProfilesByIds(ids) {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}

	const normalizedIds = normalizeObjectIdArray(ids);

	if (normalizedIds.length === 0) {
		return [];
	}

	const found = await studentsCollection
		.find({ _id: { $in: normalizedIds } })
		.toArray();
	const profileById = new Map(
		found.map((doc) => [doc._id?.toHexString() ?? "", toProfile(doc)]),
	);

	return normalizedIds
		.map((id) => profileById.get(id.toHexString()))
		.filter((item) => Boolean(item));
}

async function toStudentDetails(student) {
	const normalized = normalizeStudentDocument(student);

	const [tutors, students] = await Promise.all([
		getProfilesByIds(normalized.tutorIds),
		getProfilesByIds(normalized.studentIds),
	]);

	return {
		...normalized,
		tutors,
		students,
	};
}

/**
 * Initializes the connection to the MongoDB database.
 *
 * - Establishes a connection using environment variables for authentication.
 * - Uses the "tutors" database (or MONGO_DB override).
 * - Creates the "students" collection if it does not already exist.
 * - Inserts initial student data if the collection is empty.
 */
export async function initDB() {
	try {
		const url = `mongodb://${process.env.MONGO_USER}:${process.env.MONGO_PWD}@${process.env.MONGO_HOST}/`;

		// Only create a client if it doesn't exist
		if (!client) {
			client = new MongoClient(url);
			await client.connect();
			console.log("Connected to MongoDB");
		}

		const db = client.db(process.env.MONGO_DB || "tutors");

		// Get the list of existing collections in the database
		const collections = await db.listCollections().toArray();
		const collectionNames = collections.map((col) => col.name);

		// Create "students" collection if it does not exist
		if (!collectionNames.includes("students")) {
			console.log('Creating "students" collection...');
			await db.createCollection("students");
		}

		// Reference to the "students" collection
		studentsCollection = db.collection("students");

		// Ensure email uniqueness when possible. Older datasets may contain null/duplicate values.
		try {
			await studentsCollection.createIndex(
				{ email: 1 },
				{
					unique: true,
					partialFilterExpression: {
						email: { $exists: true, $type: "string" },
					},
				},
			);
		} catch (indexErr) {
			console.warn("Skipping email unique index setup:", indexErr);
		}

		// Check if the collection is empty and insert initial data if needed
		const userCount = await studentsCollection.countDocuments();

		if (userCount === 0) {
			console.log("Inserting initial students...");
			await studentsCollection.insertMany(database);
		}
	} catch (err) {
		if (err instanceof MongoError) {
			console.error("MongoDB connection failed:", err.message);
		} else {
			console.error("Unexpected error:", err);
		}
		throw err;
	}
}

/**
 * Resets the students collection with the default seed data.
 * @returns Number of inserted seed records.
 */
export async function resetSeedData() {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}

	await studentsCollection.deleteMany({});

	if (database.length === 0) {
		return 0;
	}

	const result = await studentsCollection.insertMany(database);
	return Object.keys(result.insertedIds).length;
}

/**
 * Retrieves all student records from the database.
 * @returns The collection of Student objects or undefined if not initialized.
 */
export async function getAll() {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}
	return await studentsCollection.find().toArray();
}

export async function getAllDetailed() {
	const all = await getAll();
	return Promise.all(all.map((student) => toStudentDetails(student)));
}

export async function getAllTutors() {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}
	return await studentsCollection.find({ roles: "Tutor" }).toArray();
}

export async function getAllTutorsDetailed() {
	const tutors = await getAllTutors();
	return Promise.all(tutors.map((tutor) => toStudentDetails(tutor)));
}
/**
 * Retrieves a single student by unique ID.
 * @param id - The ID of the student to retrieve.
 * @returns The student object if found, otherwise undefined.
 */
export async function getOne(id) {
	// Check that the collection is initialized.

	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}
	return await studentsCollection?.findOne({ _id: new ObjectId(id) });
}

export async function getOneDetailed(id) {
	const student = await getOne(id);
	if (!student) {
		return null;
	}

	return toStudentDetails(student);
}

/**
 * Adds a new student to the database.
 * @param student - The Student object to add.
 */
export async function addOne(student) {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}
	const result = await studentsCollection.insertOne(student);
	const createdStudent = {
		...student,
		_id: result.insertedId,
	};

	await syncStudentRelations(result.insertedId, null, createdStudent);
	return createdStudent;
}

/**
 * Updates an existing student in the database.
 *
 * @param {string} studentId - The ID of the student to update.
 * @param {object} updatedData - An object containing the fields to update.
 *
 * This function:
 * - Searches for a student by ID.
 * - Updates only the specified fields using MongoDB's `$set` operator.
 * - Returns the updated student document after modification.
 */
export async function updateOneStudent(studentId, updatedData) {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}

	// Check if the student exists.
	const existingStudent = await getOne(studentId);
	if (!existingStudent) {
		return null; // Student not found
	}

	const result = await studentsCollection.findOneAndUpdate(
		{ _id: new ObjectId(studentId) },
		{ $set: updatedData },
		{ returnDocument: "after" },
	);

	if (result.value) {
		await syncStudentRelations(
			new ObjectId(studentId),
			existingStudent,
			result.value,
		);
	}

	return result.value;
}

/**
 * Deletes a student from the database.
 * @param studentId - The ID of the student to delete.
 */
export async function deleteOne(studentId) {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}

	const existingStudent = await getOne(studentId);
	if (!existingStudent) {
		return null; // Student not found
	}

	const currentId = new ObjectId(studentId);
	const deleteResult = await studentsCollection.deleteOne({ _id: currentId });

	if (deleteResult.deletedCount && deleteResult.deletedCount > 0) {
		await removeAllRelationsForStudent(currentId);
	}

	return deleteResult;
}

export async function rateTutor(tutorId, newScore, raterId) {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}

	const tutorObjectId = new ObjectId(tutorId);
	const raterObjectId = new ObjectId(raterId);

	const existingTutor = await getOne(tutorId);
	if (!existingTutor || !existingTutor.roles.includes("Tutor")) {
		return { status: "not-found" };
	}

	const existingRater = await getOne(raterId);
	if (!existingRater) {
		return { status: "rater-not-found" };
	}

	if (!existingRater.roles.includes("Student")) {
		return { status: "not-student" };
	}

	const reserveRating = await studentsCollection.updateOne(
		{ _id: raterObjectId, ratedTutorIds: { $ne: tutorObjectId } },
		{ $addToSet: { ratedTutorIds: tutorObjectId } },
	);

	if (reserveRating.matchedCount === 0) {
		return { status: "already-rated" };
	}

	const result = await studentsCollection.findOneAndUpdate(
		{ _id: tutorObjectId },
		[
			{
				$set: {
					rating: {
						$let: {
							vars: {
								currentRating: { $ifNull: ["$rating", 0] },
								currentCount: { $ifNull: ["$ratingCount", 0] },
							},
							in: {
								$divide: [
									{
										$add: [
											{
												$multiply: [
													"$$currentRating",
													"$$currentCount",
												],
											},
											newScore,
										],
									},
									{ $add: ["$$currentCount", 1] },
								],
							},
						},
					},
					ratingCount: {
						$add: [{ $ifNull: ["$ratingCount", 0] }, 1],
					},
				},
			},
		],
		{ returnDocument: "after" },
	);

	if (!result.value) {
		await studentsCollection.updateOne(
			{ _id: raterObjectId },
			{ $pull: { ratedTutorIds: tutorObjectId } },
		);
		return { status: "not-found" };
	}

	return { status: "ok", tutor: result.value };
}

export async function getByEmail(email) {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}

	return studentsCollection.findOne({ email: email.trim().toLowerCase() });
}
