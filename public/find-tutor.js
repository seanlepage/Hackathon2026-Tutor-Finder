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
			const availabilityTags = [];
			if (tutor.inPerson) availabilityTags.push("In-Person");
			if (tutor.online) availabilityTags.push("Online");

			return `
        <article class="card">
            <h3>${tutor.name}</h3>
            <p class="meta">$${tutor.cost}/hr</p>
            ${subjectTags.join("")}
            ${availabilityTags
				.map((tag) => `<span class="tag">${tag}</span>`)
				.join("")}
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
				name: `${t.firstName} ${t.lastName}`,
				subjects: normalizeSubjects(t.subjects),
				inPerson: Boolean(t.inPerson),
				online: Boolean(t.online),
				cost: t.hourlyRate,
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

loadTutors();
