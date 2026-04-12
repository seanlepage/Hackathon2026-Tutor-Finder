let tutors = [];

// Check if a student is signed in so we show the Book button
const rawUser = localStorage.getItem("signedInUser");
const signedInUser = rawUser ? JSON.parse(rawUser) : null;
const isStudent = signedInUser?.roles?.includes("Student");

const nameSearch = document.getElementById("nameSearch");
const subjectFilter = document.getElementById("subjectFilter");
const typeFilter = document.getElementById("typeFilter");
const costFilter = document.getElementById("costFilter");
const sortFilter = document.getElementById("sortFilter");
const tutorGrid = document.getElementById("tutorGrid");
const filterToggle = document.getElementById("filterToggle");
const filtersPopover = document.getElementById("filtersPopover");

function toTitle(value) {
	return value === "inperson"
		? "In-Person"
		: value.charAt(0).toUpperCase() + value.slice(1);
}

/** Renders 5 clickable star buttons for a tutor card */
function renderStars(tutorId, rating, ratingCount) {
	const displayRating = ratingCount > 0 ? rating.toFixed(1) : "—";
	const stars = [1, 2, 3, 4, 5]
		.map((n) => {
			const active = n <= Math.round(rating) ? "active" : "";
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
	try {
		const res = await fetch(`/students/tutors/${tutorId}/rate`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ score }),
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
		alert("Could not submit rating. Please try again.");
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

	if (!filtered.length) {
		tutorGrid.innerHTML =
			'<div class="empty">No tutors match your filters.</div>';
		return;
	}

	tutorGrid.innerHTML = filtered
		.map((tutor) => {
			const subjectTags = tutor.subjects.map(
				(subject) => `<span class="tag">${toTitle(subject)}</span>`,
			);
			const ratingText =
				tutor.rating === null ? "New" : tutor.rating.toFixed(1);
			const encodedTutorName = encodeURIComponent(tutor.name);
			const availabilityTags = [];
			if (tutor.inPerson) availabilityTags.push("In-Person");
			if (tutor.online) availabilityTags.push("Online");

			// Build the booking URL with tutor info as query params
			const bookingUrl = `book-event.html?tutorId=${encodeURIComponent(tutor.id)}&name=${encodeURIComponent(tutor.name)}&subject=${encodeURIComponent(tutor.subject)}`;

			// Only show Book button if a student is signed in
			const bookBtn = isStudent
				? `<a class="hire-btn" href="${bookingUrl}">Book</a>`
				: `<a class="hire-btn" href="sign-in.html" style="opacity:0.6;">Sign in to Book</a>`;

			return `
				<article class="card">
					<h3>${tutor.name}</h3>
					<div class="meta-row">
						<p class="meta">$${tutor.cost}/hr</p>
						${renderStars(tutor.id, tutor.rating, tutor.ratingCount)}
					</div>
					<span class="tag">${toTitle(tutor.subject)}</span>
					${availabilityTags.map((tag) => `<span class="tag">${tag}</span>`).join("")}
					${bookBtn}
				</article>
			`;
		})
		.join("");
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
				rating: t.rating ?? 0,
				ratingCount: t.ratingCount ?? 0,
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

[nameSearch, subjectFilter, typeFilter, costFilter, sortFilter].forEach(
	(element) => {
		element.addEventListener("input", renderTutors);
		element.addEventListener("change", renderTutors);
	},
);

tutorGrid.addEventListener("click", (event) => {
	const target = event.target;
	if (!(target instanceof Element)) {
		return;
	}

	const ratingStar = target.closest(".rating-star");
	if (ratingStar) {
		const tutorId = ratingStar.getAttribute("data-tutor-id") || "";
		const score = Number(ratingStar.getAttribute("data-rate-score"));

		if (!tutorId || !Number.isFinite(score)) {
			return;
		}

		submitTutorRating(tutorId, score)
			.then((updatedTutor) => {
				const nextRating = normalizeRating(updatedTutor.rating);
				const nextCount = Number(updatedTutor.ratingCount) || 0;

				tutors = tutors.map((tutor) =>
					tutor.id === tutorId
						? {
								...tutor,
								rating: nextRating,
								ratingCount: nextCount,
							}
						: tutor,
				);

				renderTutors();
			})
			.catch((error) => {
				console.error("Failed to rate tutor:", error);
				window.alert("Could not submit rating. Please try again.");
			});

		return;
	}

	const hireButton = target.closest(".hire-btn");
	if (!hireButton) {
		return;
	}

	const encodedTutorName = hireButton.getAttribute("data-tutor") || "";
	window.location.href = `sign-in.html?hire=${encodedTutorName}`;
});

loadTutors();
