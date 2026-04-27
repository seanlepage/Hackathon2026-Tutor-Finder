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
const startDateInput = document.getElementById("startDate");
const startHourInput = document.getElementById("startHour");
const startMinuteInput = document.getElementById("startMinute");
const sessionLengthInput = document.getElementById("sessionLength");
const sessionEndNotice = document.getElementById("sessionEndNotice");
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

function combineDateAndTime(dateValue, timeValue) {
	return new Date(`${dateValue}T${timeValue}`);
}

function getTimeValue(hourValue, minuteValue) {
	return `${hourValue}:${minuteValue}`;
}

function populateTimeOptions() {
	const minuteValues = ["00", "15", "30", "45"];

	for (let h = 0; h < 24; h += 1) {
		const hh = String(h).padStart(2, "0");
		startHourInput.add(new Option(hh, hh));
	}

	for (const mm of minuteValues) {
		startMinuteInput.add(new Option(mm, mm));
	}

	startHourInput.value = "09";
	startMinuteInput.value = "00";
}

populateTimeOptions();

function toDateInputValue(date) {
	const offsetMs = date.getTimezoneOffset() * 60 * 1000;
	const local = new Date(date.getTime() - offsetMs);
	return local.toISOString().slice(0, 10);
}

function setBookingMinDate() {
	const now = new Date();
	const minDate = toDateInputValue(now);
	startDateInput.min = minDate;
}

setBookingMinDate();

function formatSessionEndNotice(start, end) {
	const startLabel = start.toLocaleString(undefined, {
		month: "short",
		day: "2-digit",
		hour: "numeric",
		minute: "2-digit",
	});

	const endLabel = end.toLocaleString(undefined, {
		month: "short",
		day: "2-digit",
		hour: "numeric",
		minute: "2-digit",
	});

	return `Session starts ${startLabel} and ends ${endLabel}.`;
}

function getComputedSessionWindow() {
	if (!startDateInput.value) {
		return null;
	}

	const sessionLengthMinutes = Number(sessionLengthInput.value || "60");
	const startTimeValue = getTimeValue(
		startHourInput.value,
		startMinuteInput.value,
	);
	const start = combineDateAndTime(startDateInput.value, startTimeValue);
	const end = new Date(start.getTime() + sessionLengthMinutes * 60 * 1000);

	return { start, end };
}

function syncEndFromStartAndLength() {
	const sessionWindow = getComputedSessionWindow();

	if (!sessionWindow) {
		setBookingMinDate();
		sessionEndNotice.textContent =
			"Select a start date and time to see when your session will end.";
		return;
	}

	sessionEndNotice.textContent = formatSessionEndNotice(
		sessionWindow.start,
		sessionWindow.end,
	);
}

startDateInput.addEventListener("change", syncEndFromStartAndLength);
startHourInput.addEventListener("change", syncEndFromStartAndLength);
startMinuteInput.addEventListener("change", syncEndFromStartAndLength);
sessionLengthInput.addEventListener("change", syncEndFromStartAndLength);

syncEndFromStartAndLength();

bookEventForm.addEventListener("submit", async (e) => {
	e.preventDefault();

	const startDateRaw = startDateInput.value;
	const startClockRaw = getTimeValue(
		startHourInput.value,
		startMinuteInput.value,
	);
	const sessionWindow = getComputedSessionWindow();
	const location = getSelectedLocation();
	const notes = notesInput.value.trim();

	if (!startDateRaw || !sessionWindow) {
		setMessage("Please set start date/time.", "error");
		return;
	}

	const startTimeDate = combineDateAndTime(startDateRaw, startClockRaw);
	const endTimeDate = sessionWindow.end;
	const startTime = startTimeDate.toISOString();
	const endTime = endTimeDate.toISOString();

	if (endTimeDate <= startTimeDate) {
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

		setMessage(
			"Booking request sent. Status is pending until the tutor accepts.",
			"ok",
		);
		bookEventForm.reset();
		syncEndFromStartAndLength();

		setTimeout(() => {
			window.location.href = "index.html";
		}, 1500);
	} catch (error) {
		setMessage(error.message || "Something went wrong.", "error");
	} finally {
		submitButton.disabled = false;
	}
});
