/**
 * Import required modules from Express and the model file.
 * - Request and Response are types from Express used for handling HTTP requests and responses.
 * - getOne, getAll, and addOne are functions from the model that interact with the database.
 */
import { Request, Response } from "express";
import {
	getAllDetailed,
	getOneDetailed,
        getByEmail,
        addOne,
	Role,
	Student,
	updateOneStudent,
	deleteOne,
	resetSeedData,
	getAllTutorsDetailed,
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

type AccountKind = "Student" | "Tutor";

function getRequestedRoles(
	body: Record<string, unknown>,
	fallbackRole: Role,
): Role[] {
	if (!validateRoles(body.roles)) {
		return [fallbackRole];
	}

	return [...new Set(body.roles)] as Role[];
}

function validateTutorFields(body: Record<string, unknown>): {
	isValid: boolean;
	message?: string;
} {
	const requiredTutorFields = [
		"subjects",
		"inPerson",
		"online",
		"hourlyRate",
	];

	for (const field of requiredTutorFields) {
		if (!(field in body)) {
			return {
				isValid: false,
				message: `Missing required field: ${field}`,
			};
		}
	}

	return { isValid: true };
}

function validateAccountBody(
	body: Record<string, unknown>,
	isPartial: boolean,
	accountKind: AccountKind,
	requestedRoles?: Role[],
): { isValid: boolean; message?: string } {
	const baseValidation = validateStudentBody(body, isPartial);
	if (!baseValidation.isValid) {
		return baseValidation;
	}

	const shouldRequireTutorFields =
		!isPartial &&
		(accountKind === "Tutor" ||
			Boolean(requestedRoles && requestedRoles.includes("Tutor")));

	if (shouldRequireTutorFields) {
		const tutorValidation = validateTutorFields(body);
		if (!tutorValidation.isValid) {
			return tutorValidation;
		}
	}

	return { isValid: true };
}

function buildAccountPayload(
	body: Record<string, unknown>,
	roles: Role[],
): Student {
	const tutorIds = parseObjectIdArray(body.tutorIds) ?? [];
	const studentIds = parseObjectIdArray(body.studentIds) ?? [];
	const subjects = Array.isArray(body.subjects)
		? body.subjects
				.filter(
					(subject): subject is string => typeof subject === "string",
				)
				.map((subject) => subject.trim())
				.filter((subject) => subject.length > 0)
		: [];

	return {
		roles,
		firstName: (body.firstName as string).trim(),
		lastName: (body.lastName as string).trim(),
		email: (body.email as string).trim().toLowerCase(),
		passwordHash: (body.passwordHash as string).trim(),
		program: (body.program as string).trim(),
		tutorIds,
		studentIds,
		subjects,
		inPerson: typeof body.inPerson === "boolean" ? body.inPerson : false,
		online: typeof body.online === "boolean" ? body.online : false,
		hourlyRate:
			typeof body.hourlyRate === "number" &&
			!Number.isNaN(body.hourlyRate)
				? body.hourlyRate
				: 0,
		rating:
			typeof body.rating === "number" && !Number.isNaN(body.rating)
				? body.rating
				: 0,
		ratingCount:
			typeof body.ratingCount === "number" &&
			Number.isInteger(body.ratingCount)
				? body.ratingCount
				: 0,
	};
}

function validateStudentBody(
	body: Record<string, unknown>,
	isPartial: boolean,
): { isValid: boolean; message?: string } {
	if (!isPartial) {
		const requiredFields = [
			"firstName",
			"lastName",
			"email",
			"passwordHash",
			"program",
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
 * POST /students - Adds a new student account to the database.
 */
export const createStudent = async (req: Request, res: Response) => {
	console.log(`Adding a new student account `);
	try {
		const newStudent = req.body as Record<string, unknown>;
		const requestedRoles = getRequestedRoles(newStudent, "Student");
		const validation = validateAccountBody(
			newStudent,
			false,
			"Student",
			requestedRoles,
		);

		if (!validation.isValid) {
			res.status(400).json({
				success: false,
				message: validation.message,
			});
			return;
		}

		const result = await addOne(
			buildAccountPayload(newStudent, requestedRoles),
		);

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
 * POST /tutors - Adds a new tutor account to the database.
 */
export const createTutor = async (req: Request, res: Response) => {
	console.log(`Adding a new tutor account `);
	try {
		const newTutor = req.body as Record<string, unknown>;
		const validation = validateAccountBody(newTutor, false, "Tutor");

		if (!validation.isValid) {
			res.status(400).json({
				success: false,
				message: validation.message,
			});
			return;
		}

		const result = await addOne(buildAccountPayload(newTutor, ["Tutor"]));

		res.status(201).json({
			success: true,
			tutor: result,
		});
	} catch (error) {
		console.error("Error adding tutor:", error);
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

		if ("rating" in updatedData) {
			payload.rating = updatedData.rating as number;
		}

		if ("ratingCount" in updatedData) {
			payload.ratingCount = updatedData.ratingCount as number;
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

export const rateTutorById = async (req: Request, res: Response) => {
	const tutorId = req.params.id;
	const newScore = req.body?.score;

	if (!ObjectId.isValid(tutorId)) {
		return res.status(400).json({
			success: false,
			message: "Invalid tutor ID format",
		});
	}

	if (typeof newScore !== "number" || Number.isNaN(newScore)) {
		return res.status(400).json({
			success: false,
			message: "score must be a number",
		});
	}

	try {
		const updatedTutor = await rateTutor(tutorId, newScore);

		if (!updatedTutor) {
			return res.status(404).json({
				success: false,
				message: "Tutor not found",
			});
		}

		return res.status(200).json({
			success: true,
			tutor: updatedTutor,
		});
	} catch (error) {
		console.error("Error rating tutor:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};

export const signInAccount = async (req: Request, res: Response) => {
        const { email, passwordHash } = req.body as {
		email?: unknown;
		passwordHash?: unknown;
	};

        if (!isNonEmptyString(email) || !isNonEmptyString(passwordHash)) {
                return res.status(400).json({
                        success: false,
                        message: "email and passwordHash are required",
                });
        }
        try {
                const account = await getByEmail(email);

                if (!account || account.passwordHash !== passwordHash) {
                        return res.status(401).json({
                                success: false,
                                message: "Invalid email or password",
                        });
                }
                return res.status(200).json({
                        success: true,
                        message: "Sign in successful",
                        account: {
                                _id: account._id,
                                firstName: account.firstName,
                                lastName: account.lastName,
                                email: account.email,
                                roles: account.roles,
                        },
                });
        } catch (error) {
                console.error("Error during sign in:", error);
                return res.status(500).json({
                        success: false,
                        message: "Internal server error",
                });
        }
};
