let tutors = [];
let recommendedTutorIds = new Set();

// Check if a student is signed in so we show the Book button
const rawUser = localStorage.getItem("signedInUser");
const signedInUser = rawUser ? JSON.parse(rawUser) : null;
const isStudent = signedInUser?.roles?.includes("Student");
const raterId = signedInUser?._id;

const signUpLink = document.getElementById("signUpLink");
const signInLink = document.getElementById("signInLink");
const signOutLink = document.getElementById("signOutLink");
const userGreeting = document.getElementById("userGreeting");

if (signedInUser) {
	if (signUpLink) signUpLink.classList.add("hidden");
	if (signInLink) signInLink.classList.add("hidden");
	if (userGreeting) {
		userGreeting.textContent = `Hi, ${signedInUser.firstName}`;
		userGreeting.classList.remove("hidden");
	}
	if (signOutLink) signOutLink.classList.remove("hidden");
}

if (signOutLink) {
	signOutLink.addEventListener("click", (e) => {
		e.preventDefault();
		localStorage.removeItem("signedInUser");
		window.location.reload();
	});
}

const nameSearch = document.getElementById("nameSearch");
const subjectFilter = document.getElementById("subjectFilter");
const typeFilter = document.getElementById("typeFilter");
const costFilter = document.getElementById("costFilter");
const sortFilter = document.getElementById("sortFilter");
const tutorGrid = document.getElementById("tutorGrid");
const filterToggle = document.getElementById("filterToggle");
const filtersPopover = document.getElementById("filtersPopover");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");
const chatStatus = document.getElementById("chatStatus");

function toTitle(value) {
	return value === "inperson"
		? "In-Person"
		: value.charAt(0).toUpperCase() + value.slice(1);
}

function normalizeSubjects(rawSubjects) {
	const asArray = Array.isArray(rawSubjects)
		? rawSubjects
		: typeof rawSubjects === "string"
			? [rawSubjects]
			: [];

	const expanded = asArray
		.flatMap((subject) => String(subject).split(","))
		.map((subject) => subject.trim().toLowerCase())
		.filter(Boolean);

	return [...new Set(expanded)];
}

function escapeHtml(value) {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#039;");
}

function appendChatMessage(role, text) {
	if (!chatMessages) {
		return;
	}

	const messageElement = document.createElement("div");
	messageElement.className = `chat-message ${role}`;
	messageElement.innerHTML = escapeHtml(text);
	chatMessages.appendChild(messageElement);
	chatMessages.scrollTop = chatMessages.scrollHeight;
}

function setChatStatus(message, isError = false) {
	if (!chatStatus) {
		return;
	}

	chatStatus.textContent = message;
	chatStatus.classList.toggle("error", isError);
}

/** Renders 5 clickable star buttons for a tutor card */
function renderStars(tutorId, rating, ratingCount) {
	const normalizedRating = Number.isFinite(Number(rating))
		? Number(rating)
		: 0;
	const normalizedCount = Number.isFinite(Number(ratingCount))
		? Number(ratingCount)
		: 0;
	const displayRating =
		normalizedCount > 0 ? normalizedRating.toFixed(1) : "—";
	const stars = [1, 2, 3, 4, 5]
		.map((n) => {
			const active = n <= Math.round(normalizedRating) ? "active" : "";
			return `<button class="rating-star ${active}" data-tutor-id="${tutorId}" data-score="${n}">★</button>`;
		})
		.join("");

	return `
		<div class="rating">
			<div class="rating-stars">${stars}</div>
			<span class="rating-value">${displayRating}</span>
		</div>
	`;
}

async function submitRating(tutorId, score) {
	if (!isStudent || !raterId) {
		alert("Please sign in as a student to rate tutors.");
		return;
	}

	try {
		const res = await fetch(`/students/tutors/${tutorId}/rate`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ score, raterId }),
		});
		const data = await res.json();
		if (!res.ok || !data.success) throw new Error(data.message);

		const tutor = tutors.find((t) => t.id === tutorId);
		if (tutor) {
			tutor.rating = data.tutor.rating;
			tutor.ratingCount = data.tutor.ratingCount;
		}
		renderTutors();
	} catch (err) {
		console.error("Failed to submit rating:", err);
		alert(err?.message || "Could not submit rating. Please try again.");
	}
}

function renderTutors() {
	const searchValue = nameSearch.value.trim().toLowerCase();
	const subjectValue = subjectFilter.value;
	const typeValue = typeFilter.value;
	const maxCost =
		costFilter.value === "all" ? Infinity : Number(costFilter.value);
	const sortValue = sortFilter.value;

	let filtered = tutors.filter((tutor) => {
		const matchesName = tutor.name.toLowerCase().includes(searchValue);
		const matchesSubject =
			subjectValue === "all" || tutor.subjects.includes(subjectValue);
		const matchesType =
			typeValue === "all" ||
			(typeValue === "online" && tutor.online) ||
			(typeValue === "inperson" && tutor.inPerson);
		const matchesCost = tutor.cost <= maxCost;
		return matchesName && matchesSubject && matchesType && matchesCost;
	});

	if (sortValue === "asc") {
		filtered = filtered.slice().sort((a, b) => a.cost - b.cost);
	} else if (sortValue === "desc") {
		filtered = filtered.slice().sort((a, b) => b.cost - a.cost);
	}

	if (recommendedTutorIds.size > 0) {
		filtered = filtered
			.slice()
			.sort(
				(a, b) =>
					Number(recommendedTutorIds.has(b.id)) -
					Number(recommendedTutorIds.has(a.id)),
			);
	}

	if (!filtered.length) {
		tutorGrid.innerHTML =
			'<div class="empty">No tutors match your filters.</div>';
		return;
	}

	tutorGrid.innerHTML = filtered
		.map((tutor) => {
			const availabilityTags = [];
			const normalizedSubjects = normalizeSubjects(tutor.subjects);
			const subjectTags = normalizedSubjects.length
				? normalizedSubjects.map(
						(subject) =>
							`<span class="tag">${toTitle(subject)}</span>`,
					)
				: ['<span class="tag">General</span>'];
			const isRecommended = recommendedTutorIds.has(tutor.id);
			if (tutor.inPerson) availabilityTags.push("In-Person");
			if (tutor.online) availabilityTags.push("Online");

			// Build the booking URL with tutor info as query params
			const bookingUrl = `book-event.html?tutorId=${encodeURIComponent(tutor.id)}&name=${encodeURIComponent(tutor.name)}&subject=${encodeURIComponent(normalizedSubjects[0] ?? "")}`;

			// Only show Book button if a student is signed in
			const bookBtn = isStudent
				? `<a class="hire-btn" href="${bookingUrl}">Book</a>`
				: `<a class="hire-btn" href="sign-in.html" style="opacity:0.6;">Sign in to Book</a>`;

			return `
				<article class="card ${isRecommended ? "ai-recommended" : ""}">
					${isRecommended ? '<span class="ai-badge">AI Pick</span>' : ""}
					<h3>${tutor.name}</h3>
					<div class="meta-row">
						<p class="meta">$${tutor.cost}/hr</p>
						${renderStars(tutor.id, tutor.rating, tutor.ratingCount)}
					</div>
					${subjectTags.join("")}
					${availabilityTags.map((tag) => `<span class="tag">${tag}</span>`).join("")}
					${bookBtn}
				</article>
			`;
		})
		.join("");
}

async function getTutorRecommendations(message) {
	const response = await fetch("/students/tutors/recommend/chat", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ message }),
	});

	const payload = await response.json();

	if (!response.ok || !payload.success) {
		throw new Error(payload.message || "Could not fetch recommendations.");
	}

	recommendedTutorIds = new Set(payload.recommendedTutorIds || []);
	renderTutors();

	const sourceLabel =
		payload.source === "gemini" ? "Gemini" : "local fallback";
	setChatStatus(`Recommendations updated using ${sourceLabel}.`, false);
	appendChatMessage(
		"assistant",
		payload.reply || "Here are a few tutors you can start with.",
	);
}

// Delegate clicks on the tutor grid for star ratings
tutorGrid.addEventListener("click", (e) => {
	const star = e.target.closest(".rating-star");
	if (star) {
		const tutorId = star.dataset.tutorId;
		const score = Number(star.dataset.score);
		submitRating(tutorId, score);
	}
});

async function loadTutors() {
	try {
		const res = await fetch("/students/tutors");
		const data = await res.json();

		if (data.success) {
			tutors = data.tutors.map((t) => ({
				id: t._id,
				name: `${t.firstName} ${t.lastName}`,
				subjects: normalizeSubjects(t.subjects),
				inPerson: Boolean(t.inPerson),
				online: Boolean(t.online),
				cost: t.hourlyRate,
				rating: Number(t.rating ?? 0),
				ratingCount: Number(t.ratingCount ?? 0),
			}));
		}
	} catch (error) {
		console.error("Failed to load tutors:", error);
	}

	renderTutors();
}

filterToggle.addEventListener("click", () => {
	const isOpen = filtersPopover.classList.toggle("open");
	filtersPopover.setAttribute("aria-hidden", String(!isOpen));
});

if (chatForm && chatInput) {
	chatForm.addEventListener("submit", async (event) => {
		event.preventDefault();
		const message = chatInput.value.trim();

		if (!message) {
			setChatStatus("Please enter a request for recommendations.", true);
			return;
		}

		appendChatMessage("user", message);
		setChatStatus("Finding tutors...", false);
		chatInput.value = "";
		chatInput.disabled = true;

		const submitButton = chatForm.querySelector("button");
		if (submitButton) {
			submitButton.disabled = true;
		}

		try {
			await getTutorRecommendations(message);
		} catch (error) {
			console.error("Tutor recommendation request failed:", error);
			setChatStatus(
				error?.message ||
					"Something went wrong getting recommendations.",
				true,
			);
			appendChatMessage(
				"assistant",
				"I could not process that request. Try again with subject, budget, and format details.",
			);
		} finally {
			chatInput.disabled = false;
			if (submitButton) {
				submitButton.disabled = false;
			}
			chatInput.focus();
		}
	});
}

[nameSearch, subjectFilter, typeFilter, costFilter, sortFilter].forEach(
	(element) => {
		element.addEventListener("input", renderTutors);
		element.addEventListener("change", renderTutors);
	},
);

loadTutors();
