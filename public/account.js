const rawUser = localStorage.getItem("signedInUser");
const signedInUser = rawUser ? JSON.parse(rawUser) : null;
const isTutor = Boolean(signedInUser?.roles?.includes("Tutor"));

const accountMain = document.getElementById("accountMain");
const signOutLink = document.getElementById("signOutLink");
const accountHeading = document.getElementById("accountHeading");
const accountSubtitle = document.getElementById("accountSubtitle");
const tutoringSection = document.getElementById("tutoringSection");
const openSessionsSection = document.getElementById("openSessionsSection");

const studentAppointmentsContainer = document.getElementById(
	"studentAppointments",
);
const tutoringAppointmentsContainer = document.getElementById(
	"tutoringAppointments",
);
const openSessionsContainer = document.getElementById("openSessions");

if (!signedInUser) {
	accountMain.innerHTML = `
		<div class="access-denied">
			<h2>Sign In Required</h2>
			<p>Please sign in to view your account appointments.</p>
			<br/>
			<a href="sign-in.html">Sign In</a>
		</div>
	`;
	throw new Error("Not signed in");
}

signOutLink.addEventListener("click", (event) => {
	event.preventDefault();
	localStorage.removeItem("signedInUser");
	window.location.href = "sign-in.html";
});

accountHeading.textContent = `${signedInUser.firstName}'s Account`;
accountSubtitle.textContent =
	"Review your learning sessions, tutoring appointments, and open availability in one place.";

if (!isTutor) {
	tutoringSection?.remove();
	openSessionsSection?.remove();
	accountSubtitle.textContent =
		"Review your learning sessions and upcoming tutoring appointments in one place.";
}

function formatDateTime(isoString) {
	const date = new Date(isoString);
	return date.toLocaleString("en-CA", {
		weekday: "short",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
		hour12: true,
	});
}

function formatLocation(location) {
	return location === "inperson" ? "In-Person" : "Online";
}

function formatStatus(status) {
	if (status === "available") {
		return { label: "Open", className: "status-available" };
	}
	if (status === "pending") {
		return { label: "Pending", className: "status-pending" };
	}
	if (status === "unavailable") {
		return { label: "Booked", className: "status-unavailable" };
	}
	return { label: "Cancelled", className: "status-cancelled" };
}

function toTitle(value) {
	if (!value) {
		return "General";
	}
	return value.charAt(0).toUpperCase() + value.slice(1);
}

function renderEmpty(container, text) {
	container.innerHTML = `<div class="empty">${text}</div>`;
}

async function acceptBooking(eventId) {
	try {
		const response = await fetch(`/events/${eventId}/accept`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ tutorId: signedInUser._id }),
		});
		const data = await response.json();

		if (!response.ok || !data.success) {
			throw new Error(data.message || "Could not accept booking.");
		}

		loadAccountAppointments();
	} catch (error) {
		alert(error.message || "Could not accept booking.");
	}
}

function buildCounterpartyText(event, currentUserId, nameById) {
	if (event.studentId === currentUserId) {
		const tutorName = nameById.get(event.tutorId) || "Unknown Tutor";
		return `Tutor: ${tutorName}`;
	}

	if (event.tutorId === currentUserId) {
		if (!event.studentId) {
			return "No student booked yet";
		}

		const studentName = nameById.get(event.studentId) || "Unknown Student";
		return `Student: ${studentName}`;
	}

	return "";
}

function renderCards(
	container,
	events,
	currentUserId,
	nameById,
	{ showAccept = false } = {},
) {
	if (!events.length) {
		return;
	}

	container.innerHTML = events
		.map((event) => {
			const status = formatStatus(event.status);
			const counterparty = buildCounterpartyText(
				event,
				currentUserId,
				nameById,
			);
			const acceptBtn =
				showAccept && event.status === "pending"
					? `<button class="appointment-btn accept-btn" data-event-id="${event._id}">Accept Booking</button>`
					: "";

			return `
				<article class="appointment-card">
					<div class="appointment-header">
						<span class="appointment-subject">${toTitle(event.subject)}</span>
						<span class="appointment-status ${status.className}">${status.label}</span>
					</div>
					<p class="appointment-meta">${formatDateTime(event.startTime)} -> ${formatDateTime(event.endTime)}</p>
					<p class="appointment-meta">Location: ${formatLocation(event.location)}</p>
					${counterparty ? `<p class="appointment-meta">${counterparty}</p>` : ""}
					${event.notes ? `<p class="appointment-note">${event.notes}</p>` : ""}
					${acceptBtn ? `<div class="appointment-actions">${acceptBtn}</div>` : ""}
				</article>
			`;
		})
		.join("");
}

tutoringAppointmentsContainer?.addEventListener("click", (event) => {
	const acceptBtn = event.target.closest(".accept-btn");
	if (!acceptBtn) {
		return;
	}

	acceptBooking(acceptBtn.dataset.eventId);
});

function sortByStartTime(events) {
	return events.slice().sort((a, b) => {
		return (
			new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
		);
	});
}

async function loadAccountAppointments() {
	studentAppointmentsContainer.innerHTML =
		'<div class="empty">Loading...</div>';
	if (isTutor) {
		tutoringAppointmentsContainer.innerHTML =
			'<div class="empty">Loading...</div>';
		openSessionsContainer.innerHTML = '<div class="empty">Loading...</div>';
	}

	try {
		const requests = [
			fetch(`/events?studentId=${signedInUser._id}`),
			fetch("/students"),
		];

		if (isTutor) {
			requests.push(fetch(`/events?tutorId=${signedInUser._id}`));
		}

		const responses = await Promise.all(requests);
		const studentRes = responses[0];
		const peopleRes = responses[1];
		const tutorRes = isTutor ? responses[2] : null;

		const payloadRequests = [studentRes.json(), peopleRes.json()];
		if (isTutor && tutorRes) {
			payloadRequests.push(tutorRes.json());
		}

		const payloads = await Promise.all(payloadRequests);
		const studentPayload = payloads[0];
		const peoplePayload = payloads[1];
		const tutorPayload = isTutor
			? payloads[2]
			: { success: true, events: [] };

		if (!studentPayload.success || !tutorPayload.success) {
			throw new Error("Could not load appointments.");
		}

		const nameById = new Map();
		if (peoplePayload.success && Array.isArray(peoplePayload.students)) {
			for (const person of peoplePayload.students) {
				nameById.set(
					String(person._id),
					`${person.firstName} ${person.lastName}`,
				);
			}
		}

		const studentEvents = sortByStartTime(studentPayload.events || []);
		const tutorEvents = sortByStartTime(tutorPayload.events || []);

		const tutoringAppointments = tutorEvents.filter(
			(event) =>
				event.status === "unavailable" || event.status === "pending",
		);
		const openSessions = tutorEvents.filter(
			(event) => event.status === "available",
		);

		if (studentEvents.length === 0) {
			renderEmpty(
				studentAppointmentsContainer,
				"You have not booked any tutoring appointments yet.",
			);
		} else {
			renderCards(
				studentAppointmentsContainer,
				studentEvents,
				signedInUser._id,
				nameById,
			);
		}

		if (!isTutor) {
			return;
		}

		if (tutoringAppointments.length === 0) {
			renderEmpty(
				tutoringAppointmentsContainer,
				"No students have booked your tutoring slots yet.",
			);
		} else {
			renderCards(
				tutoringAppointmentsContainer,
				tutoringAppointments,
				signedInUser._id,
				nameById,
				{ showAccept: true },
			);
		}

		if (openSessions.length === 0) {
			renderEmpty(
				openSessionsContainer,
				"You do not have any open sessions posted right now.",
			);
		} else {
			renderCards(
				openSessionsContainer,
				openSessions,
				signedInUser._id,
				nameById,
			);
		}
	} catch (error) {
		console.error("Failed to load account appointments:", error);
		renderEmpty(
			studentAppointmentsContainer,
			"Could not load your appointments. Please try again.",
		);
		if (isTutor) {
			renderEmpty(
				tutoringAppointmentsContainer,
				"Could not load your tutoring appointments. Please try again.",
			);
			renderEmpty(
				openSessionsContainer,
				"Could not load your open sessions. Please try again.",
			);
		}
	}
}

loadAccountAppointments();
