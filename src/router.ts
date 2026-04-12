import { Router } from "express";
import {
createStudent,
createTutor,
deleteStudent,
getAllStudents,
getAllTutors,
getOneStudent,
signInAccount,
seedStudents,
rateTutorById,
updateStudent,
} from "./controller";

const studentRouter: Router = Router();

studentRouter.get("/", getAllStudents); // Get all students

studentRouter.get("/tutors", getAllTutors);

studentRouter.post("/tutors", createTutor);

studentRouter.get("/:id", getOneStudent);

studentRouter.post("/tutors/:id/rate", rateTutorById);

studentRouter.post("/", createStudent);

studentRouter.post("/sign-in", signInAccount);

studentRouter.post("/seed", seedStudents);

studentRouter.put("/:id", updateStudent);

studentRouter.delete("/:id", deleteStudent);

export default studentRouter;
