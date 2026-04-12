// ─── Auth state ───────────────────────────────────────────────────────────────

const rawUser = localStorage.getItem("signedInUser");
const signedInUser = rawUser ? JSON.parse(rawUser) : null;
const isTutor = signedInUser?.roles?.includes("Tutor");
const isStudent = signedInUser?.roles?.includes("Student");

// ─── Navbar ───────────────────────────────────────────────────────────────────

const signInLink = document.getElementById("signInLink");
const signOutLink = document.getElementById("signOutLink");
const userGreeting = document.getElementById("userGreeting");
const postSlotLink = document.getElementById("postSlotLink");

if (signedInUser) {
	// Hide sign in, show greeting + sign out
	signInLink.classList.add("hidden");
	userGreeting.textContent = `Hi, ${signedInUser.firstName}`;
	userGreeting.classList.remove("hidden");
	signOutLink.classList.remove("hidden");

	// Show "Post a Slot" link only for tutors
	if (isTutor) {
		postSlotLink.classList.remove("hidden");
	}
}

signOutLink.addEventListener("click", (e) => {
	e.preventDefault();
	localStorage.removeItem("signedInUser");
	window.location.reload();
});

// ─── Events section ───────────────────────────────────────────────────────────

const eventsList = document.getElementById("eventsList");
const eventsTitle = document.getElementById("eventsTitle");
const eventsSubtitle = document.getElementById("eventsSubtitle");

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
	if (status === "available")
		return { label: "Available", cls: "status-available" };
	if (status === "unavailable")
		return { label: "Booked", cls: "status-unavailable" };
	return { label: "Cancelled", cls: "status-cancelled" };
}

function capitalize(str) {
	return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Renders a single event card.
 * showClaim — show "Claim" button (students viewing available slots)
 * showCancel — show "Cancel" button (tutors viewing their own slots)
 */
function renderEventCard(
	event,
	{ showClaim = false, showCancel = false } = {},
) {
	const { label, cls } = formatStatus(event.status);

	const claimBtn =
		showClaim && event.status === "available"
			? `<button class="event-btn claim-btn" data-id="${event._id}">Claim Slot</button>`
			: "";

	const cancelBtn =
		showCancel && event.status !== "cancelled"
			? `<button class="event-btn cancel-btn" data-id="${event._id}">Cancel</button>`
			: "";

	return `
		<article class="event-card">
			<div class="event-card-top">
				<span class="event-subject">${capitalize(event.subject)}</span>
				<span class="event-status ${cls}">${label}</span>
			</div>
			<p class="event-time">🕐 ${formatDateTime(event.startTime)} → ${formatDateTime(event.endTime)}</p>
			<p class="event-location">📍 ${formatLocation(event.location)}</p>
			${event.notes ? `<p class="event-notes">${event.notes}</p>` : ""}
			<div class="event-actions">
				${claimBtn}
				${cancelBtn}
			</div>
		</article>
	`;
}

function renderEmpty(message) {
	eventsList.innerHTML = `<p class="events-empty">${message}</p>`;
}

async function claimSlot(eventId) {
	try {
		const res = await fetch(`/events/${eventId}/claim`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ studentId: signedInUser._id }),
		});
		const data = await res.json();
		if (!res.ok || !data.success) throw new Error(data.message);
		loadEvents(); // refresh the list
	} catch (err) {
		alert(err.message || "Could not claim slot.");
	}
}

async function cancelSlot(eventId) {
	if (!confirm("Are you sure you want to cancel this slot?")) return;
	try {
		const res = await fetch(`/events/${eventId}/cancel`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
		});
		const data = await res.json();
		if (!res.ok || !data.success) throw new Error(data.message);
		loadEvents(); // refresh the list
	} catch (err) {
		alert(err.message || "Could not cancel slot.");
	}
}

// Delegate click events on the list
eventsList.addEventListener("click", (e) => {
	const claimBtn = e.target.closest(".claim-btn");
	const cancelBtn = e.target.closest(".cancel-btn");
	if (claimBtn) claimSlot(claimBtn.dataset.id);
	if (cancelBtn) cancelSlot(cancelBtn.dataset.id);
});

async function loadEvents() {
	eventsList.innerHTML = `<p class="events-loading">Loading...</p>`;

	try {
		let url = "/events?available=true"; // default: show available slots
		let showClaim = false;
		let showCancel = false;

		if (isTutor) {
			// Tutors see their own slots and can cancel them
			url = `/events?tutorId=${signedInUser._id}`;
			eventsTitle.textContent = "My Availability Slots";
			eventsSubtitle.textContent =
				"Manage the slots you've posted for students.";
			showCancel = true;
		} else if (isStudent) {
			// Students see available slots and can claim them,
			// plus their already-claimed slots
			eventsTitle.textContent = "Available Slots";
			eventsSubtitle.textContent =
				"Browse open tutoring slots and claim one that works for you.";
			showClaim = true;
		} else {
			// Not signed in — show all available slots, read-only
			eventsTitle.textContent = "Available Slots";
			eventsSubtitle.textContent = "Sign in to claim a slot.";
		}

		const res = await fetch(url);
		const data = await res.json();

		if (!data.success || data.events.length === 0) {
			renderEmpty(
				isTutor
					? 'You haven\'t posted any slots yet. Click "Post a Slot" above to get started.'
					: "No slots available right now. Check back soon!",
			);
		} else {
			eventsList.innerHTML = data.events
				.map((event) =>
					renderEventCard(event, { showClaim, showCancel }),
				)
				.join("");
		}

		// If student, also load their claimed slots below
		if (isStudent) {
			const claimedRes = await fetch(
				`/events?studentId=${signedInUser._id}`,
			);
			const claimedData = await claimedRes.json();

			if (claimedData.success && claimedData.events.length > 0) {
				const divider = `
					<div class="events-divider">
						<h3>My Booked Slots</h3>
					</div>
				`;
				eventsList.innerHTML +=
					divider +
					claimedData.events
						.map((event) => renderEventCard(event))
						.join("");
			}
		}
	} catch (err) {
		eventsList.innerHTML = `<p class="events-empty">Failed to load events. Is the server running?</p>`;
		console.error("Failed to load events:", err);
	}
}

loadEvents();
