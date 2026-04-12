let tutors = [];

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

function normalizeSubjects(subjects) {
	if (!Array.isArray(subjects)) {
		return [];
	}

	return subjects
		.map((subject) => String(subject).trim().toLowerCase())
		.filter((subject) => subject.length > 0);
}

function normalizeRating(value) {
	const rating = Number(value);
	if (!Number.isFinite(rating)) {
		return null;
	}

	return Math.max(0, Math.min(5, rating));
}

function normalizeTutorId(value) {
	if (typeof value === "string") {
		return value;
	}

	if (value && typeof value === "object") {
		if (typeof value.$oid === "string") {
			return value.$oid;
		}

		if (typeof value.toString === "function") {
			const asString = value.toString();
			return asString === "[object Object]" ? "" : asString;
		}
	}

	return "";
}

function renderRatingStars(tutorId, rating) {
	const rounded = rating === null ? 0 : Math.round(rating);

	return Array.from({ length: 5 }, (_, index) => {
		const score = index + 1;
		const activeClass = score <= rounded ? " active" : "";

		return `<button class="rating-star${activeClass}" type="button" data-rate-score="${score}" data-tutor-id="${tutorId}" aria-label="Rate ${score} star${score > 1 ? "s" : ""}">&#9733;</button>`;
	}).join("");
}

async function submitTutorRating(tutorId, score) {
	const response = await fetch(
		`/students/tutors/${encodeURIComponent(tutorId)}/rate`,
		{
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ score }),
		},
	);

	const data = await response.json();
	if (!response.ok || !data.success) {
		throw new Error(data.message || "Failed to submit rating.");
	}

	return data.tutor;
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

			return `
        <article class="card">
            <h3>${tutor.name}</h3>
            <div class="meta-row">
                <p class="meta">$${tutor.cost}/hr</p>
				<div class="rating" role="group" aria-label="Rate ${tutor.name}">
					<div class="rating-stars">${renderRatingStars(tutor.id, tutor.rating)}</div>
					<span class="rating-value">${ratingText}</span>
				</div>
            </div>
            ${subjectTags.join("")}
            ${availabilityTags
				.map((tag) => `<span class="tag">${tag}</span>`)
				.join("")}
            <button class="hire-btn" type="button" data-tutor="${encodedTutorName}">Hire</button>
        </article>
    `;
		})
		.join("");
}

async function loadTutors() {
	try {
		const res = await fetch("/students/tutors");
		const data = await res.json();

		if (data.success) {
			tutors = data.tutors.map((t) => ({
				id: normalizeTutorId(t._id),
				name: `${t.firstName} ${t.lastName}`,
				subjects: normalizeSubjects(t.subjects),
				inPerson: Boolean(t.inPerson),
				online: Boolean(t.online),
				cost: t.hourlyRate,
				rating: normalizeRating(t.rating),
				ratingCount: Number(t.ratingCount) || 0,
			}));
		}
	} catch (err) {
		console.error("Failed to load tutors:", err);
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
