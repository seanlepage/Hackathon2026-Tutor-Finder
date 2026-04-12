/**
 * Model for students. This is a simplified version of an actual
 * model that may be used in a larger application.
 */
import {
	Collection,
	ObjectId,
	MongoClient,
	MongoError,
	DeleteResult,
} from "mongodb";

let studentsCollection: Collection<Student> | undefined;
let client: MongoClient;

/**
 * Allowed role values.
 */
export type Role = "Tutor" | "Student";

/**
 * Interface representing a person in the students collection.
 * A person can be a student, tutor, or both.
 */
export interface Student {
	_id?: ObjectId;
	roles: Role[];
	firstName: string;
	lastName: string;
	email: string;
	passwordHash: string;
	program: string;
	tutorIds: ObjectId[];
	studentIds: ObjectId[];
	subjects: string[];
	inPerson: boolean;
	online: boolean;
	hourlyRate: number;
	rating: number;
	ratingCount: number;
	ratedTutorIds?: ObjectId[];
}

export interface StudentProfile {
	_id?: ObjectId;
	roles: Role[];
	firstName: string;
	lastName: string;
	email: string;
	program: string;
	subjects: string[];
	inPerson: boolean;
	online: boolean;
	hourlyRate: number;
	rating: number;
	ratingCount: number;
}

export interface StudentDetails extends Student {
	tutors: StudentProfile[];
	students: StudentProfile[];
}

/**
 * Initial documents added to our students collection.
 */
const mayaId = new ObjectId();
const liamId = new ObjectId();
const noaId = new ObjectId();
const emmaId = new ObjectId();

type SeedTutor = {
	name: string;
	subject: string;
	type: "online" | "inperson" | "both";
	cost: number;
	rating: number;
	ratingCount: number;
};

const seedTutors: SeedTutor[] = [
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

export const database: Student[] = seedTutors.map((t) => {
	const [firstName, lastName] = t.name.split(" ");
	const isOnline = t.type === "online" || t.type === "both";
	const isInPerson = t.type === "inperson" || t.type === "both";

	return {
		_id: new ObjectId(),
		roles: ["Tutor"] as Role[],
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

function uniqueIds(ids: ObjectId[]): ObjectId[] {
	const byHex = new Map<string, ObjectId>();
	for (const id of ids) {
		byHex.set(id.toHexString(), id);
	}
	return Array.from(byHex.values());
}

function idDiff(nextIds: ObjectId[], prevIds: ObjectId[]): ObjectId[] {
	const prevSet = new Set(prevIds.map((id) => id.toHexString()));
	return nextIds.filter((id) => !prevSet.has(id.toHexString()));
}

async function syncStudentRelations(
	currentId: ObjectId,
	previous: Student | null,
	next: Student,
) {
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

async function removeAllRelationsForStudent(currentId: ObjectId) {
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

function toProfile(student: Student): StudentProfile {
	const normalized = normalizeStudentDocument(student as Partial<Student>);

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

function normalizeRoles(value: unknown): Role[] {
	if (!Array.isArray(value)) {
		return ["Student"];
	}

	const roles = value.filter(
		(role): role is Role => role === "Tutor" || role === "Student",
	);

	if (roles.length === 0) {
		return ["Student"];
	}

	return [...new Set(roles)];
}

function normalizeStudentDocument(
	raw: Partial<Student> & { name?: string },
): Student {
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

function normalizeSubjects(value: unknown): string[] {
	if (!Array.isArray(value)) {
		return [];
	}

	return value
		.filter((v): v is string => typeof v === "string")
		.map((subject) => subject.trim())
		.filter((subject) => subject.length > 0);
}

function normalizeBoolean(value: unknown): boolean {
	return typeof value === "boolean" ? value : false;
}

function normalizeHourlyRate(value: unknown): number {
	if (typeof value !== "number" || Number.isNaN(value) || value < 0) {
		return 0;
	}

	return value;
}

function normalizeRating(value: unknown): number {
	if (typeof value !== "number" || Number.isNaN(value) || value < 0) {
		return 0;
	}

	return value;
}

function normalizeRatingCount(value: unknown): number {
	if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
		return 0;
	}

	return value;
}

function normalizeObjectIdArray(value: unknown): ObjectId[] {
	if (!Array.isArray(value)) {
		return [];
	}

	const normalized: ObjectId[] = [];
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

async function getProfilesByIds(ids: unknown): Promise<StudentProfile[]> {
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
		.filter((item): item is StudentProfile => Boolean(item));
}

async function toStudentDetails(student: Student): Promise<StudentDetails> {
	const normalized = normalizeStudentDocument(
		student as Partial<Student> & { name?: string },
	);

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
export async function resetSeedData(): Promise<number> {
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
export async function getAll(): Promise<Student[]> {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}
	return await studentsCollection.find().toArray();
}

export async function getAllDetailed(): Promise<StudentDetails[]> {
	const all = await getAll();
	return Promise.all(all.map((student) => toStudentDetails(student)));
}

export async function getAllTutors(): Promise<Student[]> {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}
	return await studentsCollection.find({ roles: "Tutor" }).toArray();
}

export async function getAllTutorsDetailed(): Promise<StudentDetails[]> {
	const tutors = await getAllTutors();
	return Promise.all(tutors.map((tutor) => toStudentDetails(tutor)));
}
/**
 * Retrieves a single student by unique ID.
 * @param id - The ID of the student to retrieve.
 * @returns The student object if found, otherwise undefined.
 */
export async function getOne(id: string): Promise<Student | null> {
	// Check that the collection is initialized.

	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}
	return await studentsCollection?.findOne({ _id: new ObjectId(id) });
}

export async function getOneDetailed(
	id: string,
): Promise<StudentDetails | null> {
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
export async function addOne(student: Student): Promise<Student> {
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
 * @param {Partial<Student>} updatedData - An object containing the fields to update.
 * @returns {Promise<Student | undefined>} - The updated student object if found, otherwise undefined.
 *
 * This function:
 * - Searches for a student by ID.
 * - Updates only the specified fields using MongoDB's `$set` operator.
 * - Returns the updated student document after modification.
 * @see https://www.typescriptlang.org/docs/handbook/utility-types.html#partialtype
 */
export async function updateOneStudent(
	studentId: string,
	updatedData: Partial<Student>,
): Promise<Student | null> {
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
export async function deleteOne(
	studentId: string,
): Promise<DeleteResult | null> {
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

export async function rateTutor(
	tutorId: string,
	newScore: number,
	raterId: string,
): Promise<
	| { status: "ok"; tutor: Student }
	| {
			status:
				| "not-found"
				| "rater-not-found"
				| "not-student"
				| "already-rated";
	  }
> {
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

export async function getByEmail(email: string): Promise<Student | null> {
	if (!studentsCollection) {
		throw new Error("Database not initialized. Call initDB() first.");
	}

	return studentsCollection.findOne({ email: email.trim().toLowerCase() });
}
