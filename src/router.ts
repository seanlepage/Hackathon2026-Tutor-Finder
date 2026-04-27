import { Router } from "express";
import {
	createStudent,
	createTutor,
	deleteStudent,
	getAllStudents,
	getAllTutors,
	getOneStudent,
	recommendTutorsWithChat,
	signInAccount,
	seedStudents,
	rateTutorById,
	updateStudent,
} from "./controller";

const studentRouter: Router = Router();

studentRouter.get("/", getAllStudents);

studentRouter.get("/tutors", getAllTutors);
studentRouter.get("/:id", getOneStudent);

studentRouter.post("/", createStudent);
studentRouter.post("/sign-in", signInAccount);
studentRouter.post("/seed", seedStudents);
studentRouter.post("/tutors", createTutor);
studentRouter.post("/tutors/recommend/chat", recommendTutorsWithChat);
studentRouter.post("/tutors/:id/rate", rateTutorById);

studentRouter.put("/:id", updateStudent);
studentRouter.delete("/:id", deleteStudent);

export default studentRouter;
