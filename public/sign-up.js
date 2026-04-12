const roleStudent = document.getElementById("roleStudent");
const roleTutor = document.getElementById("roleTutor");
const studentFields = document.getElementById("studentFields");
const tutorFields = document.getElementById("tutorFields");
const gradeLevel = document.getElementById("gradeLevel");
const learningGoals = document.getElementById("learningGoals");
const subjects = document.getElementById("subjects");
const hourlyRate = document.getElementById("hourlyRate");
const signupForm = document.getElementById("signupForm");
const formMessage = document.getElementById("formMessage");

function applyRoles() {
	const isStudent = roleStudent.checked;
	const isTutor = roleTutor.checked;

	studentFields.classList.toggle("hidden", !isStudent);
	tutorFields.classList.toggle("hidden", !isTutor);

	gradeLevel.required = isStudent;
	learningGoals.required = isStudent;
	subjects.required = isTutor;
	hourlyRate.required = isTutor;
}

[roleStudent, roleTutor].forEach((checkbox) => {
	checkbox.addEventListener("change", () => {
		applyRoles();
		formMessage.textContent = "";
		formMessage.className = "form-message";
	});
});

signupForm.addEventListener("submit", (event) => {
	event.preventDefault();

	if (!roleStudent.checked && !roleTutor.checked) {
		formMessage.textContent = "Select at least one role: Student or Tutor.";
		formMessage.className = "form-message error";
		return;
	}

	const password = document.getElementById("password").value;
	const confirmPassword = document.getElementById("confirmPassword").value;

	if (password !== confirmPassword) {
		formMessage.textContent = "Passwords do not match.";
		formMessage.className = "form-message error";
		return;
	}

	if (password.length < 8) {
		formMessage.textContent =
			"Use at least 8 characters for your password.";
		formMessage.className = "form-message error";
		return;
	}

	formMessage.textContent =
		"Account details look good. Connect this form to your API to complete sign up.";
	formMessage.className = "form-message ok";
});

applyRoles();
