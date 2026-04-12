// ─── Auth guard — only students can book ─────────────────────────────────────

const rawUser = localStorage.getItem("signedInUser");
const signedInUser = rawUser ? JSON.parse(rawUser) : null;

if (!signedInUser) {
	document.querySelector("main").innerHTML = `
		<div class="access-denied">
			<h2>Sign In Required</h2>
			<p>You need to be signed in as a student to book a session.</p>
			<br/>
			<a href="sign-in.html">Sign In</a>
		</div>
	`;
	throw new Error("Not signed in");
}

if (!signedInUser.roles.includes("Student")) {
	document.querySelector("main").innerHTML = `
		<div class="access-denied">
			<h2>Students Only</h2>
			<p>Only students can book tutoring sessions.</p>
			<br/>
			<a href="index.html">Go Home</a>
		</div>
	`;
	throw new Error("Not a student");
}

// ─── Read URL params ──────────────────────────────────────────────────────────

const params = new URLSearchParams(window.location.search);
const tutorId = params.get("tutorId");
const tutorName = params.get("name");
const subject = params.get("subject");

if (!tutorId || !tutorName || !subject) {
	document.querySelector("main").innerHTML = `
		<div class="access-denied">
			<h2>Missing Tutor Info</h2>
			<p>Please go back and select a tutor from the browse page.</p>
			<br/>
			<a href="find-tutor.html">Browse Tutors</a>
		</div>
	`;
	throw new Error("Missing URL params");
}

// ─── Pre-fill read-only fields ────────────────────────────────────────────────

document.getElementById("tutorName").value = tutorName;
document.getElementById("subject").value =
	subject.charAt(0).toUpperCase() + subject.slice(1);

// ─── Form elements ────────────────────────────────────────────────────────────

const bookEventForm = document.getElementById("bookEventForm");
const startTimeInput = document.getElementById("startTime");
const endTimeInput = document.getElementById("endTime");
const notesInput = document.getElementById("notes");
const formMessage = document.getElementById("formMessage");
const submitButton = bookEventForm.querySelector('button[type="submit"]');

// ─── Helpers ──────────────────────────────────────────────────────────────────

function setMessage(text, type) {
	formMessage.textContent = text;
	formMessage.className = `form-message ${type}`;
}

function getSelectedLocation() {
	return (
		document.querySelector('input[name="location"]:checked')?.value ??
		"online"
	);
}

function toISO(datetimeLocalValue) {
	return new Date(datetimeLocalValue).toISOString();
}

// ─── Submit ───────────────────────────────────────────────────────────────────

bookEventForm.addEventListener("submit", async (e) => {
	e.preventDefault();

	const startTimeRaw = startTimeInput.value;
	const endTimeRaw = endTimeInput.value;
	const location = getSelectedLocation();
	const notes = notesInput.value.trim();

	if (!startTimeRaw || !endTimeRaw) {
		setMessage("Please set both a start and end time.", "error");
		return;
	}

	const startTime = toISO(startTimeRaw);
	const endTime = toISO(endTimeRaw);

	if (new Date(endTime) <= new Date(startTime)) {
		setMessage("End time must be after start time.", "error");
		return;
	}

	try {
		submitButton.disabled = true;
		setMessage("Booking your session...", "");

		const response = await fetch("/events", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				tutorId,
				studentId: signedInUser._id, // ← passing studentId triggers bookEvent on the backend
				subject: subject,
				startTime,
				endTime,
				location,
				notes,
			}),
		});

		const data = await response.json();

		if (!response.ok || !data.success) {
			throw new Error(data.message || "Booking failed.");
		}

		setMessage("Session booked successfully!", "ok");
		bookEventForm.reset();

		setTimeout(() => {
			window.location.href = "index.html";
		}, 1500);
	} catch (error) {
		setMessage(error.message || "Something went wrong.", "error");
	} finally {
		submitButton.disabled = false;
	}
});
