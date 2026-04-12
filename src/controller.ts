/**
 * Import required modules from Express and the model file.
 * - Request and Response are types from Express used for handling HTTP requests and responses.
 * - getOne, getAll, and addOne are functions from the model that interact with the database.
 */
import { Request, Response } from "express";
import {
	getAllDetailed,
	getOneDetailed,
	addOne,
	updateOneStudent,
	deleteOne,
	resetSeedData,
	getAllTutorsDetailed,
	getByEmail,
	rateTutor,
} from "./model";
import { ObjectId } from "mongodb";

const ALLOWED_ROLES = new Set(["Tutor", "Student"]);

function isNonEmptyString(value: unknown): value is string {
	return typeof value === "string" && value.trim().length > 0;
}

function parseObjectIdArray(value: unknown): ObjectId[] | null {
	if (!Array.isArray(value)) {
		return null;
	}

	const parsedIds: ObjectId[] = [];
	for (const item of value) {
		if (typeof item !== "string" || !ObjectId.isValid(item)) {
			return null;
		}
		parsedIds.push(new ObjectId(item));
	}

	return parsedIds;
}

function validateRoles(value: unknown): value is ("Tutor" | "Student")[] {
	if (!Array.isArray(value) || value.length === 0) {
		return false;
	}

	return value.every(
		(role) => typeof role === "string" && ALLOWED_ROLES.has(role),
	);
}

function validateStudentBody(
	body: Record<string, unknown>,
	isPartial: boolean,
): { isValid: boolean; message?: string } {
	if (!isPartial) {
		const requiredFields = [
			"roles",
			"firstName",
			"lastName",
			"email",
			"passwordHash",
			"program",
			"subjects",
			"inPerson",
			"online",
			"hourlyRate",
		];

		for (const field of requiredFields) {
			if (!(field in body)) {
				return {
					isValid: false,
					message: `Missing required field: ${field}`,
				};
			}
		}
	}

	if ("password" in body) {
		return {
			isValid: false,
			message: "Use passwordHash only. Raw password is not allowed.",
		};
	}

	if ("roles" in body && !validateRoles(body.roles)) {
		return {
			isValid: false,
			message:
				"roles must be a non-empty array containing Tutor and/or Student",
		};
	}

	if ("firstName" in body && !isNonEmptyString(body.firstName)) {
		return {
			isValid: false,
			message: "firstName must be a non-empty string",
		};
	}

	if ("lastName" in body && !isNonEmptyString(body.lastName)) {
		return {
			isValid: false,
			message: "lastName must be a non-empty string",
		};
	}

	if ("email" in body && !isNonEmptyString(body.email)) {
		return { isValid: false, message: "email must be a non-empty string" };
	}

	if ("passwordHash" in body && !isNonEmptyString(body.passwordHash)) {
		return {
			isValid: false,
			message: "passwordHash must be a non-empty string",
		};
	}

	if ("program" in body && !isNonEmptyString(body.program)) {
		return {
			isValid: false,
			message: "program must be a non-empty string",
		};
	}

	if ("tutorIds" in body && parseObjectIdArray(body.tutorIds) === null) {
		return {
			isValid: false,
			message: "tutorIds must be an array of valid ObjectId strings",
		};
	}

	if ("studentIds" in body && parseObjectIdArray(body.studentIds) === null) {
		return {
			isValid: false,
			message: "studentIds must be an array of valid ObjectId strings",
		};
	}

	if (
		"subjects" in body &&
		(!Array.isArray(body.subjects) ||
			!body.subjects.every(
				(subject) =>
					typeof subject === "string" && subject.trim().length > 0,
			))
	) {
		return {
			isValid: false,
			message: "subjects must be an array of non-empty strings",
		};
	}

	if ("inPerson" in body && typeof body.inPerson !== "boolean") {
		return {
			isValid: false,
			message: "inPerson must be a boolean",
		};
	}

	if ("online" in body && typeof body.online !== "boolean") {
		return {
			isValid: false,
			message: "online must be a boolean",
		};
	}

	if (
		"hourlyRate" in body &&
		(typeof body.hourlyRate !== "number" ||
			Number.isNaN(body.hourlyRate) ||
			body.hourlyRate < 0)
	) {
		return {
			isValid: false,
			message: "hourlyRate must be a non-negative number",
		};
	}

	return { isValid: true };
}

/**
 * TODO: Copy the route handling logic from the previous exercise
 * into these functions. You will need to use the data from
 * the model.ts file to handle the requests.
 */

/**
 * Handles GET requests to /students.
 * Retrieves all students from the database and sends them as a response.
 */
export const getAllStudents = async (req: Request, res: Response) => {
	try {
		const students = await getAllDetailed();

		res.status(200).json({
			success: true,
			students,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};

/**
 * Handles GET requests to /students/:id
 * Fetches a single student by ID.
 */
export const getOneStudent = async (req: Request, res: Response) => {
	console.log(`Getting one student by ID `);
	const studentId = req.params.id; // Extract ID from request parameters
	if (!ObjectId.isValid(studentId)) {
		res.status(400).json({
			success: false,
			message: "Invalid student ID format",
		});
		return;
	}

	try {
		const foundStudent = await getOneDetailed(studentId);

		/** TODO Return appropriate server responses */
		if (foundStudent) {
			res.status(200).json({
				success: true,
				student: foundStudent,
			});
		} else {
			res.status(404).json({
				success: false,
				message: "Student not found",
			});
		}
	} catch (error) {
		console.error("Error fetching student:", error);
		res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};

/**
 * POST /students - Adds a new student to the database.
 */
export const createStudent = async (req: Request, res: Response) => {
	console.log(`Adding a new student `);
	try {
		const newStudent = req.body as Record<string, unknown>;
		const validation = validateStudentBody(newStudent, false);

		if (!validation.isValid) {
			res.status(400).json({
				success: false,
				message: validation.message,
			});
			return;
		}

		const tutorIds = parseObjectIdArray(newStudent.tutorIds) ?? [];
		const studentIds = parseObjectIdArray(newStudent.studentIds) ?? [];

		const result = await addOne({
			roles: [...new Set(newStudent.roles as ("Tutor" | "Student")[])],
			firstName: (newStudent.firstName as string).trim(),
			lastName: (newStudent.lastName as string).trim(),
			email: (newStudent.email as string).trim().toLowerCase(),
			passwordHash: (newStudent.passwordHash as string).trim(),
			program: (newStudent.program as string).trim(),
			tutorIds,
			studentIds,
			subjects: (newStudent.subjects as string[]).map((subject) =>
				subject.trim(),
			),
			inPerson: newStudent.inPerson as boolean,
			online: newStudent.online as boolean,
			hourlyRate: newStudent.hourlyRate as number,
			rating: 0,
			ratingCount: 0,
		});

		res.status(201).json({
			success: true,
			student: result,
		});
	} catch (error) {
		console.error("Error adding student:", error);
		res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};

/**
 * PUT /students/:id - Updates an existing student by ID.
 */
export const updateStudent = async (req: Request, res: Response) => {
	const studentId = req.params.id; // Extract ID from request parameters
	const updatedData = req.body as Record<string, unknown>;
	try {
		if (!ObjectId.isValid(studentId)) {
			return res.status(400).json({
				success: false,
				message: "Invalid student ID format",
			});
		}

		const validation = validateStudentBody(updatedData, true);
		if (!validation.isValid) {
			return res.status(400).json({
				success: false,
				message: validation.message,
			});
		}

		const payload: Record<string, unknown> = { ...updatedData };

		if ("roles" in updatedData) {
			payload.roles = [
				...new Set(updatedData.roles as ("Tutor" | "Student")[]),
			];
		}

		if ("email" in updatedData) {
			payload.email = (updatedData.email as string).trim().toLowerCase();
		}

		if ("firstName" in updatedData) {
			payload.firstName = (updatedData.firstName as string).trim();
		}

		if ("lastName" in updatedData) {
			payload.lastName = (updatedData.lastName as string).trim();
		}

		if ("program" in updatedData) {
			payload.program = (updatedData.program as string).trim();
		}

		if ("passwordHash" in updatedData) {
			payload.passwordHash = (updatedData.passwordHash as string).trim();
		}

		if ("tutorIds" in updatedData) {
			payload.tutorIds = parseObjectIdArray(updatedData.tutorIds) ?? [];
		}

		if ("studentIds" in updatedData) {
			payload.studentIds =
				parseObjectIdArray(updatedData.studentIds) ?? [];
		}

		if ("subjects" in updatedData) {
			payload.subjects = (updatedData.subjects as string[]).map(
				(subject) => subject.trim(),
			);
		}

		if ("inPerson" in updatedData) {
			payload.inPerson = updatedData.inPerson as boolean;
		}

		if ("online" in updatedData) {
			payload.online = updatedData.online as boolean;
		}

		if ("hourlyRate" in updatedData) {
			payload.hourlyRate = updatedData.hourlyRate as number;
		}

		const updatedStudent = await updateOneStudent(studentId, payload);
		if (!updatedStudent) {
			return res.status(404).json({
				success: false,
				message: "Student not found",
			});
		} else {
			return res.status(200).json({
				success: true,
				student: updatedStudent,
			});
		}
	} catch (error) {
		console.error("Error updating student:", error);
		res.status(500).json({ message: "Internal server error" });
	}
};

/**
 * DELETE /students/:id - Deletes a student from the database by ID.
 */
export const deleteStudent = async (req: Request, res: Response) => {
	const studentId = req.params.id; // Extract ID from request parameters
	try {
		/** Complete this section */
		if (!ObjectId.isValid(studentId)) {
			return res.status(400).json({
				success: false,
				message: "Invalid student ID format",
			});
		}
		const deleteResult = await deleteOne(studentId);
		if (deleteResult?.deletedCount === 0) {
			return res.status(404).json({
				success: false,
				message: "Student not found",
			});
		} else {
			return res.status(200).json({
				success: true,
				message: "Student deleted successfully",
			});
		}
	} catch (error) {
		console.error("Error deleting student:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};

/**
 * POST /students/seed - Resets and reseeds the students collection.
 */
export const seedStudents = async (req: Request, res: Response) => {
	try {
		const insertedCount = await resetSeedData();
		return res.status(200).json({
			success: true,
			message: "Students collection reseeded successfully",
			insertedCount,
		});
	} catch (error) {
		console.error("Error reseeding students:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};

export const getAllTutors = async (req: Request, res: Response) => {
	try {
		const tutors = await getAllTutorsDetailed();
		res.status(200).json({ success: true, tutors });
	} catch (error) {
		res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};

export const signInAccount = async (req: Request, res: Response) => {
	const { email, passwordHash } = req.body;

	if (!email || !passwordHash) {
		return res.status(400).json({
			success: false,
			message: "Email and passwordHash are required.",
		});
	}

	try {
		const account = await getByEmail(email);

		if (!account || account.passwordHash !== passwordHash) {
			return res.status(401).json({
				success: false,
				message: "Invalid email or password.",
			});
		}

		// Strip passwordHash before sending back to client
		const { passwordHash: _, ...safeAccount } = account;

		return res.status(200).json({
			success: true,
			account: safeAccount,
		});
	} catch (error) {
		console.error("Error signing in:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};

/**
 * POST /students/tutors - Adds a new tutor account to the database.
 */
export const createTutor = async (req: Request, res: Response) => {
	try {
		const newTutor = req.body as Record<string, unknown>;
		const validation = validateStudentBody(newTutor, false);

		if (!validation.isValid) {
			return res.status(400).json({
				success: false,
				message: validation.message,
			});
		}

		const result = await addOne({
			roles: ["Tutor"],
			firstName: (newTutor.firstName as string).trim(),
			lastName: (newTutor.lastName as string).trim(),
			email: (newTutor.email as string).trim().toLowerCase(),
			passwordHash: (newTutor.passwordHash as string).trim(),
			program: (newTutor.program as string).trim(),
			tutorIds: [],
			studentIds: [],
			subjects: (newTutor.subjects as string[]).map((s) => s.trim()),
			inPerson: newTutor.inPerson as boolean,
			online: newTutor.online as boolean,
			hourlyRate: newTutor.hourlyRate as number,
			rating: 0,
			ratingCount: 0,
		});

		return res.status(201).json({
			success: true,
			tutor: result,
		});
	} catch (error) {
		console.error("Error adding tutor:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};

/**
 * POST /students/tutors/:id/rate - Rates a tutor by ID.
 * Body: { score: number, raterId: string }
 */
export const rateTutorById = async (req: Request, res: Response) => {
	const tutorId = req.params.id;
	const { score, raterId } = req.body;

	if (!ObjectId.isValid(tutorId)) {
		return res.status(400).json({
			success: false,
			message: "Invalid tutor ID format",
		});
	}

	if (
		typeof score !== "number" ||
		Number.isNaN(score) ||
		score < 1 ||
		score > 5
	) {
		return res.status(400).json({
			success: false,
			message: "score must be a number between 1 and 5",
		});
	}

	if (typeof raterId !== "string" || !ObjectId.isValid(raterId)) {
		return res.status(400).json({
			success: false,
			message: "raterId must be a valid student ID",
		});
	}

	try {
		const ratingResult = await rateTutor(tutorId, score, raterId);

		if (ratingResult.status !== "ok") {
			if (ratingResult.status === "not-found") {
				return res.status(404).json({
					success: false,
					message: "Tutor not found",
				});
			}

			if (ratingResult.status === "rater-not-found") {
				return res.status(404).json({
					success: false,
					message: "Rater account not found",
				});
			}

			if (ratingResult.status === "not-student") {
				return res.status(403).json({
					success: false,
					message: "Only students can rate tutors",
				});
			}

			return res.status(409).json({
				success: false,
				message: "You have already rated this tutor",
			});
		}

		return res.status(200).json({
			success: true,
			tutor: ratingResult.tutor,
		});
	} catch (error) {
		console.error("Error rating tutor:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};
