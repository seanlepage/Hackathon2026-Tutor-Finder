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
const startDateInput = document.getElementById("startDate");
const startHourInput = document.getElementById("startHour");
const startMinuteInput = document.getElementById("startMinute");
const endDateDisplayInput = document.getElementById("endDateDisplay");
const endHourInput = document.getElementById("endHour");
const endMinuteInput = document.getElementById("endMinute");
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

function combineDateAndTime(dateValue, timeValue) {
	return new Date(`${dateValue}T${timeValue}`);
}

function getTimeValue(hourValue, minuteValue) {
	return `${hourValue}:${minuteValue}`;
}

function toDateInputValue(date) {
	const offsetMs = date.getTimezoneOffset() * 60 * 1000;
	const local = new Date(date.getTime() - offsetMs);
	return local.toISOString().slice(0, 10);
}

function formatDisplayDate(date) {
	return date.toLocaleDateString(undefined, {
		year: "numeric",
		month: "short",
		day: "2-digit",
	});
}

function getComputedEndDate(startDateValue, startTimeValue, endTimeValue) {
	const baseDate = new Date(`${startDateValue}T00:00`);

	if (endTimeValue < startTimeValue) {
		baseDate.setDate(baseDate.getDate() + 1);
	}

	return baseDate;
}

function populateTimeOptions() {
	const minuteValues = ["00", "15", "30", "45"];

	for (let h = 0; h < 24; h += 1) {
		const hh = String(h).padStart(2, "0");
		startHourInput.add(new Option(hh, hh));
		endHourInput.add(new Option(hh, hh));
	}

	for (const mm of minuteValues) {
		startMinuteInput.add(new Option(mm, mm));
		endMinuteInput.add(new Option(mm, mm));
	}
}

function setDefaultTimeSelection() {
	startHourInput.value = "09";
	startMinuteInput.value = "00";
	endHourInput.value = "10";
	endMinuteInput.value = "00";
}

function setCreateMinDate() {
	startDateInput.min = toDateInputValue(new Date());
}

function syncEndDateDisplay() {
	if (!startDateInput.value) {
		endDateDisplayInput.value = "";
		return;
	}

	const startTimeValue = getTimeValue(
		startHourInput.value,
		startMinuteInput.value,
	);
	const endTimeValue = getTimeValue(endHourInput.value, endMinuteInput.value);
	const computedEndDate = getComputedEndDate(
		startDateInput.value,
		startTimeValue,
		endTimeValue,
	);
	endDateDisplayInput.value = formatDisplayDate(computedEndDate);
}

populateTimeOptions();
setDefaultTimeSelection();
setCreateMinDate();
syncEndDateDisplay();

startDateInput.addEventListener("change", syncEndDateDisplay);
startHourInput.addEventListener("change", syncEndDateDisplay);
startMinuteInput.addEventListener("change", syncEndDateDisplay);
endHourInput.addEventListener("change", syncEndDateDisplay);
endMinuteInput.addEventListener("change", syncEndDateDisplay);

// ─── Submit ───────────────────────────────────────────────────────────────────

createEventForm.addEventListener("submit", async (event) => {
	event.preventDefault();

	const subject = subjectInput.value;
	const startDateRaw = startDateInput.value;
	const startClockRaw = getTimeValue(
		startHourInput.value,
		startMinuteInput.value,
	);
	const endClockRaw = getTimeValue(endHourInput.value, endMinuteInput.value);
	const location = getSelectedLocation();
	const notes = notesInput.value.trim();

	// Client-side validation
	if (!subject) {
		setMessage("Please select a subject.", "error");
		return;
	}

	if (!startDateRaw) {
		setMessage("Please set start date/time and end time.", "error");
		return;
	}

	if (startClockRaw === endClockRaw) {
		setMessage("End time must be different from start time.", "error");
		return;
	}

	const computedEndDate = getComputedEndDate(
		startDateRaw,
		startClockRaw,
		endClockRaw,
	);
	const endDateRaw = toDateInputValue(computedEndDate);

	const startTimeDate = combineDateAndTime(startDateRaw, startClockRaw);
	const endTimeDate = combineDateAndTime(endDateRaw, endClockRaw);
	const startTime = startTimeDate.toISOString();
	const endTime = endTimeDate.toISOString();

	if (endTimeDate <= startTimeDate) {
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
		setDefaultTimeSelection();
		syncEndDateDisplay();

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
