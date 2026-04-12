// ─── Auth guard — only tutors can access this page ───────────────────────────

const rawUser = localStorage.getItem("signedInUser");
const signedInUser = rawUser ? JSON.parse(rawUser) : null;

if (!signedInUser || !signedInUser.roles.includes("Tutor")) {
	// Replace the page content with an access denied message
	document.querySelector("main").innerHTML = `
		<div class="access-denied">
			<h2>Tutors Only</h2>
			<p>You need to be signed in as a tutor to post availability slots.</p>
			<br/>
			<a href="sign-in.html">Sign In</a>
		</div>
	`;
	throw new Error("Access denied: not a tutor"); // stop the rest of the script
}

// ─── Form elements ────────────────────────────────────────────────────────────

const createEventForm = document.getElementById("createEventForm");
const subjectInput = document.getElementById("subject");
const startTimeInput = document.getElementById("startTime");
const endTimeInput = document.getElementById("endTime");
const notesInput = document.getElementById("notes");
const formMessage = document.getElementById("formMessage");
const submitButton = createEventForm.querySelector('button[type="submit"]');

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

/** Convert a datetime-local string to an ISO 8601 string */
function toISO(datetimeLocalValue) {
	return new Date(datetimeLocalValue).toISOString();
}

// ─── Submit ───────────────────────────────────────────────────────────────────

createEventForm.addEventListener("submit", async (event) => {
	event.preventDefault();

	const subject = subjectInput.value;
	const startTimeRaw = startTimeInput.value;
	const endTimeRaw = endTimeInput.value;
	const location = getSelectedLocation();
	const notes = notesInput.value.trim();

	// Client-side validation
	if (!subject) {
		setMessage("Please select a subject.", "error");
		return;
	}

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
		setMessage("Posting your slot...", "");

		const response = await fetch("/events", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				tutorId: signedInUser._id,
				subject,
				startTime,
				endTime,
				location,
				notes,
			}),
		});

		const data = await response.json();

		if (!response.ok || !data.success) {
			throw new Error(data.message || "Failed to post slot.");
		}

		setMessage("Slot posted successfully!", "ok");
		createEventForm.reset();

		// Redirect to home after a short delay so they can see the success message
		setTimeout(() => {
			window.location.href = "index.html";
		}, 1500);
	} catch (error) {
		setMessage(error.message || "Something went wrong.", "error");
	} finally {
		submitButton.disabled = false;
	}
});
