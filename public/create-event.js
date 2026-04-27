// ─── Auth guard — only tutors can access this page ───────────────────────────

const rawUser = localStorage.getItem("signedInUser");
const signedInUser = rawUser ? JSON.parse(rawUser) : null;

if (!signedInUser || !signedInUser.roles.includes("Tutor")) {
document.querySelector("main").innerHTML = `
<div class="access-denied">
<h2>Tutors Only</h2>
<p>You need to be signed in as a tutor to post availability slots.</p>
<br/>
<a href="sign-in.html">Sign In</a>
</div>
`;
throw new Error("Access denied: not a tutor");
}

// ─── Form elements ────────────────────────────────────────────────────────────

const createEventForm = document.getElementById("createEventForm");
const subjectInput = document.getElementById("subject");
const startDateInput = document.getElementById("startDate");
const startHourInput = document.getElementById("startHour");
const startMinuteInput = document.getElementById("startMinute");
const sessionLengthInput = document.getElementById("sessionLength");
const sessionEndNotice = document.getElementById("sessionEndNotice");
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

function populateTimeOptions() {
const minuteValues = ["00", "15", "30", "45"];

for (let h = 0; h < 24; h += 1) {
const hh = String(h).padStart(2, "0");
startHourInput.add(new Option(hh, hh));
}

for (const mm of minuteValues) {
startMinuteInput.add(new Option(mm, mm));
}
}

function setDefaultTimeSelection() {
startHourInput.value = "09";
startMinuteInput.value = "00";
sessionLengthInput.value = "60";
}

function setCreateMinDate() {
startDateInput.min = toDateInputValue(new Date());
}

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
sessionEndNotice.textContent =
"Select a start date and time to see when your session will end.";
return;
}

sessionEndNotice.textContent = formatSessionEndNotice(
sessionWindow.start,
sessionWindow.end,
);
}

populateTimeOptions();
setDefaultTimeSelection();
setCreateMinDate();
syncEndFromStartAndLength();

startDateInput.addEventListener("change", syncEndFromStartAndLength);
startHourInput.addEventListener("change", syncEndFromStartAndLength);
startMinuteInput.addEventListener("change", syncEndFromStartAndLength);
sessionLengthInput.addEventListener("change", syncEndFromStartAndLength);

// ─── Submit ───────────────────────────────────────────────────────────────────

createEventForm.addEventListener("submit", async (event) => {
event.preventDefault();

const subject = subjectInput.value;
const startDateRaw = startDateInput.value;
const startClockRaw = getTimeValue(
startHourInput.value,
startMinuteInput.value,
);
const sessionWindow = getComputedSessionWindow();
const location = getSelectedLocation();
const notes = notesInput.value.trim();

if (!subject) {
setMessage("Please select a subject.", "error");
return;
}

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
