const roleStudent = document.getElementById("roleStudent");
const roleTutor = document.getElementById("roleTutor");
const studentFields = document.getElementById("studentFields");
const tutorFields = document.getElementById("tutorFields");
const fullName = document.getElementById("fullName");
const email = document.getElementById("email");
const gradeLevel = document.getElementById("gradeLevel");
const learningGoals = document.getElementById("learningGoals");
const subjects = document.getElementById("subjects");
const hourlyRate = document.getElementById("hourlyRate");
const availabilityInPerson = document.getElementById("availabilityInPerson");
const availabilityOnline = document.getElementById("availabilityOnline");
const signupForm = document.getElementById("signupForm");
const formMessage = document.getElementById("formMessage");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");

function setFormMessage(message, type) {
	formMessage.textContent = message;
	formMessage.className = `form-message ${type}`;
}

function splitName(name) {
	const parts = name
		.trim()
		.split(/\s+/)
		.filter((part) => part.length > 0);

	if (parts.length === 0) {
		return { firstName: "", lastName: "" };
	}

	if (parts.length === 1) {
		return { firstName: parts[0], lastName: "User" };
	}

	return {
		firstName: parts[0],
		lastName: parts.slice(1).join(" "),
	};
}

async function sha256(value) {
	const encoder = new TextEncoder();
	const data = encoder.encode(value);
	const hashBuffer = await crypto.subtle.digest("SHA-256", data);
	const hashArray = Array.from(new Uint8Array(hashBuffer));
	return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

function parseSubjects(value) {
	return value
		.split(",")
		.map((subject) => subject.trim())
		.filter((subject) => subject.length > 0);
}

function buildBasePayload(passwordHash) {
	const { firstName, lastName } = splitName(fullName.value);

	return {
		firstName,
		lastName,
		email: email.value.trim().toLowerCase(),
		passwordHash,
		program: gradeLevel.value.trim() || "Undeclared",
	};
}

function applyRoles() {
	const isStudent = roleStudent.checked;
	const isTutor = roleTutor.checked;

	studentFields.classList.toggle("hidden", !isStudent);
	tutorFields.classList.toggle("hidden", !isTutor);

	gradeLevel.required = isStudent;
	learningGoals.required = isStudent;
	subjects.required = isTutor;
	hourlyRate.required = isTutor;

	if (!isTutor) {
		availabilityInPerson.checked = false;
		availabilityOnline.checked = true;
	}
}

[roleStudent, roleTutor].forEach((checkbox) => {
	checkbox.addEventListener("change", () => {
		applyRoles();
		formMessage.textContent = "";
		formMessage.className = "form-message";
	});
});

signupForm.addEventListener("submit", async (event) => {
	event.preventDefault();

	if (!roleStudent.checked && !roleTutor.checked) {
		setFormMessage("Select one role: Student or Tutor.", "error");
		return;
	}

	const password = passwordInput.value;
	const confirmPassword = confirmPasswordInput.value;

	if (!fullName.value.trim()) {
		setFormMessage("Full name is required.", "error");
		return;
	}

	if (password !== confirmPassword) {
		setFormMessage("Passwords do not match.", "error");
		return;
	}

	if (password.length < 8) {
		setFormMessage("Use at least 8 characters for your password.", "error");
		return;
	}

	if (roleTutor.checked) {
		const tutorSubjects = parseSubjects(subjects.value);
		const rate = Number(hourlyRate.value);
		const inPerson = availabilityInPerson.checked;
		const online = availabilityOnline.checked;

		if (tutorSubjects.length === 0) {
			setFormMessage(
				"Add at least one subject for a tutor account.",
				"error",
			);
			return;
		}

		if (!Number.isFinite(rate) || rate <= 0) {
			setFormMessage("Hourly rate must be a positive number.", "error");
			return;
		}

		if (!inPerson && !online) {
			setFormMessage(
				"Select at least one availability option for tutor accounts.",
				"error",
			);
			return;
		}
	}

	try {
		signupForm.querySelector('button[type="submit"]').disabled = true;
		setFormMessage("Creating your account...", "");

		const passwordHash = await sha256(password);
		const basePayload = buildBasePayload(passwordHash);
		const selectedRoles = [];
		if (roleStudent.checked) {
			selectedRoles.push("Student");
		}
		if (roleTutor.checked) {
			selectedRoles.push("Tutor");
		}

		let endpoint = "/students";
		let payload = {
			...basePayload,
			roles: selectedRoles,
			subjects: [],
			inPerson: false,
			online: false,
			hourlyRate: 0,
		};

		if (roleTutor.checked && !roleStudent.checked) {
			endpoint = "/students/tutors";
			payload = {
				...basePayload,
				roles: ["Tutor"],
				program: basePayload.program || "General Tutoring",
				subjects: parseSubjects(subjects.value),
				inPerson: availabilityInPerson.checked,
				online: availabilityOnline.checked,
				hourlyRate: Number(hourlyRate.value),
			};
		} else if (roleTutor.checked && roleStudent.checked) {
			payload = {
				...basePayload,
				roles: ["Student", "Tutor"],
				program: basePayload.program || "General Tutoring",
				subjects: parseSubjects(subjects.value),
				inPerson: availabilityInPerson.checked,
				online: availabilityOnline.checked,
				hourlyRate: Number(hourlyRate.value),
			};
		}

		const response = await fetch(endpoint, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify(payload),
		});

		const data = await response.json();

		if (!response.ok || !data.success) {
			throw new Error(data.message || "Account creation failed.");
		}

		const account = data.student || data.tutor;
		if (!account) {
			throw new Error(
				"Account was created, but sign-in data is missing.",
			);
		}

		localStorage.setItem("signedInUser", JSON.stringify(account));

		setFormMessage(
			`Welcome ${account.firstName}. Your account is ready.`,
			"ok",
		);
		window.location.href = "index.html";
	} catch (error) {
		setFormMessage(error.message || "Could not create account.", "error");
	} finally {
		signupForm.querySelector('button[type="submit"]').disabled = false;
	}
});

applyRoles();
