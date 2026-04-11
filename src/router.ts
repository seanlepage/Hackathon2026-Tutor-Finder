import { Router } from "express";
import {
	createStudent,
	deleteStudent,
	getAllStudents,
	getOneStudent,
	seedStudents,
	updateStudent,
} from "./controller";

const studentRouter: Router = Router();

studentRouter.get("/", getAllStudents); // Get all students

studentRouter.get("/:id", getOneStudent);

studentRouter.post("/", createStudent);

studentRouter.post("/seed", seedStudents);

studentRouter.put("/:id", updateStudent);

studentRouter.delete("/:id", deleteStudent);

export default studentRouter;
