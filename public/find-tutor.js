import { getAllTutors } from "../src/controller";

const tutors = getAllTutors();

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
			subjectValue === "all" || tutor.subject === subjectValue;
		const matchesType = typeValue === "all" || tutor.type === typeValue;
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
			return `
				<article class="card">
					<h3>${tutor.name}</h3>
					<p class="meta">$${tutor.cost}/hr</p>
					<span class="tag">${toTitle(tutor.subject)}</span>
					<span class="tag">${toTitle(tutor.type)}</span>
				</article>
			`;
		})
		.join("");
}

async function loadTutors() {
	const res = await fetch("/students/tutors");
	const data = await res.json();
	tutors = data.tutors;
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
renderTutors();
