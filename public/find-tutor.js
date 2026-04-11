const tutors = [
	{ name: "Olivia Chen", subject: "math", type: "online", cost: 40 },
	{ name: "James Wilson", subject: "science", type: "inperson", cost: 50 },
	{ name: "Sophia Martinez", subject: "english", type: "online", cost: 28 },
	{ name: "Benjamin Lee", subject: "math", type: "inperson", cost: 60 },
	{ name: "Isabella Thompson", subject: "science", type: "online", cost: 35 },

	{ name: "Lucas Anderson", subject: "english", type: "inperson", cost: 45 },
	{ name: "Emma White", subject: "math", type: "online", cost: 32 },
	{ name: "Mason Harris", subject: "science", type: "inperson", cost: 55 },
	{ name: "Amelia Clark", subject: "english", type: "online", cost: 30 },
	{ name: "Henry Lewis", subject: "math", type: "inperson", cost: 65 },

	{ name: "Charlotte Walker", subject: "science", type: "online", cost: 38 },
	{ name: "Daniel Hall", subject: "english", type: "inperson", cost: 42 },
	{ name: "Harper Young", subject: "math", type: "online", cost: 33 },
	{ name: "Matthew King", subject: "science", type: "inperson", cost: 58 },
	{ name: "Evelyn Scott", subject: "english", type: "online", cost: 29 },

	{ name: "Sebastian Adams", subject: "math", type: "inperson", cost: 70 },
	{ name: "Abigail Baker", subject: "science", type: "online", cost: 36 },
	{ name: "Jack Nelson", subject: "english", type: "inperson", cost: 40 },
	{ name: "Ella Carter", subject: "math", type: "online", cost: 31 },
	{ name: "David Mitchell", subject: "science", type: "inperson", cost: 62 },

	{ name: "Grace Perez", subject: "english", type: "online", cost: 27 },
	{ name: "Logan Roberts", subject: "math", type: "inperson", cost: 68 },
	{ name: "Lily Turner", subject: "science", type: "online", cost: 34 },
	{ name: "Owen Phillips", subject: "english", type: "inperson", cost: 44 },
	{ name: "Zoe Campbell", subject: "math", type: "online", cost: 29 },
];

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

renderTutors();
