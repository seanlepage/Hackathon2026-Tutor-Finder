import { useEffect, useRef, useState } from "react";
import { Navbar } from "../common.jsx";
import { post, request, toTitle } from "../common.js";

function normalizeSubjects(subjects) {
	const values = Array.isArray(subjects)
		? subjects
		: typeof subjects === "string"
			? [subjects]
			: [];
	return [
		...new Set(
			values
				.flatMap((subject) => String(subject).split(","))
				.map((subject) => subject.trim().toLowerCase())
				.filter(Boolean),
		),
	];
}

export function FindTutor({ user }) {
	const [tutors, setTutors] = useState([]);
	const [loadError, setLoadError] = useState("");
	const [search, setSearch] = useState("");
	const [subject, setSubject] = useState("all");
	const [type, setType] = useState("all");
	const [cost, setCost] = useState("all");
	const [sort, setSort] = useState("none");
	const [filtersOpen, setFiltersOpen] = useState(false);
	const [recommended, setRecommended] = useState([]);
	const [messages, setMessages] = useState([]);
	const [chat, setChat] = useState("");
	const [chatStatus, setChatStatus] = useState("");
	const [chatError, setChatError] = useState(false);
	const [busy, setBusy] = useState(false);
	const messagesRef = useRef(null);
	const inputRef = useRef(null);
	const isStudent = user?.roles?.includes("Student");

	useEffect(() => {
		request("/students/tutors")
			.then((data) => {
				setTutors(
					data.tutors.map((tutor) => ({
						id: tutor._id,
						name: `${tutor.firstName} ${tutor.lastName}`,
						subjects: normalizeSubjects(tutor.subjects),
						inPerson: Boolean(tutor.inPerson),
						online: Boolean(tutor.online),
						cost: tutor.hourlyRate,
						rating: Number(tutor.rating ?? 0),
						ratingCount: Number(tutor.ratingCount ?? 0),
					})),
				);
			})
			.catch((error) => {
				console.error("Failed to load tutors:", error);
				setLoadError("Could not load tutors. Please try again.");
			});
	}, []);

	useEffect(() => {
		if (messagesRef.current)
			messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
	}, [messages]);

	async function rate(tutorId, score) {
		if (!isStudent || !user?._id) {
			window.alert("Please sign in as a student to rate tutors.");
			return;
		}
		try {
			const data = await post(`/students/tutors/${tutorId}/rate`, {
				score,
				raterId: user._id,
			});
			setTutors((current) =>
				current.map((tutor) =>
					tutor.id === tutorId
						? {
								...tutor,
								rating: data.tutor.rating,
								ratingCount: data.tutor.ratingCount,
							}
						: tutor,
				),
			);
		} catch (error) {
			console.error("Failed to submit rating:", error);
			window.alert(
				error.message || "Could not submit rating. Please try again.",
			);
		}
	}

	async function submitChat(event) {
		event.preventDefault();
		const message = chat.trim();
		if (!message) {
			setChatError(true);
			setChatStatus("Please enter a request for recommendations.");
			return;
		}
		setMessages((current) => [...current, { role: "user", text: message }]);
		setChat("");
		setChatError(false);
		setChatStatus("Finding tutors...");
		setBusy(true);
		try {
			const data = await post("/students/tutors/recommend/chat", {
				message,
			});
			setRecommended(data.recommendedTutorIds || []);
			setChatStatus(
				`Recommendations updated using ${data.source === "gemini" ? "Gemini" : "local fallback"}.`,
			);
			setMessages((current) => [
				...current,
				{
					role: "assistant",
					text:
						data.reply ||
						"Here are a few tutors you can start with.",
				},
			]);
		} catch (error) {
			console.error("Tutor recommendation request failed:", error);
			setChatError(true);
			setChatStatus(
				error.message ||
					"Something went wrong getting recommendations.",
			);
			setMessages((current) => [
				...current,
				{
					role: "assistant",
					text: "I could not process that request. Try again with subject, budget, and format details.",
				},
			]);
		} finally {
			setBusy(false);
			inputRef.current?.focus();
		}
	}

	let filtered = tutors.filter(
		(tutor) =>
			tutor.name.toLowerCase().includes(search.trim().toLowerCase()) &&
			(subject === "all" || tutor.subjects.includes(subject)) &&
			(type === "all" ||
				(type === "online" && tutor.online) ||
				(type === "inperson" && tutor.inPerson)) &&
			(cost === "all" || tutor.cost <= Number(cost)),
	);
	if (sort === "asc") filtered.sort((a, b) => a.cost - b.cost);
	if (sort === "desc") filtered.sort((a, b) => b.cost - a.cost);
	if (recommended.length)
		filtered.sort(
			(a, b) =>
				Number(recommended.includes(b.id)) -
				Number(recommended.includes(a.id)),
		);

	return (
		<>
			<Navbar user={user} showSignUp />
			<div className="hero">
				<img
					src="https://images.unsplash.com/photo-1523240795612-9a054b0db644"
					alt="Tutoring"
				/>
				<div className="overlay">Find the Perfect Tutor</div>
			</div>
			<div className="controls">
				<input
					className="search-input"
					type="text"
					placeholder="Search tutor by name..."
					aria-label="Search tutor by name"
					value={search}
					onChange={(event) => setSearch(event.target.value)}
				/>
				<button
					className="filter-toggle"
					type="button"
					aria-expanded={filtersOpen}
					onClick={() => setFiltersOpen(!filtersOpen)}
				>
					Filters
				</button>
			</div>
			<div
				className={`filters-popover ${filtersOpen ? "open" : ""}`}
				aria-hidden={!filtersOpen}
			>
				<div className="filters-panel">
					<div className="field">
						<label htmlFor="subjectFilter">Subject</label>
						<select
							id="subjectFilter"
							value={subject}
							onChange={(event) => setSubject(event.target.value)}
						>
							<option value="all">All Subjects</option>
							<option value="math">Math</option>
							<option value="science">Science</option>
							<option value="english">English</option>
						</select>
					</div>
					<div className="field">
						<label htmlFor="typeFilter">Type</label>
						<select
							id="typeFilter"
							value={type}
							onChange={(event) => setType(event.target.value)}
						>
							<option value="all">All Types</option>
							<option value="online">Online</option>
							<option value="inperson">In-Person</option>
						</select>
					</div>
					<div className="field">
						<label htmlFor="costFilter">Max Cost (per hour)</label>
						<select
							id="costFilter"
							value={cost}
							onChange={(event) => setCost(event.target.value)}
						>
							<option value="all">Any Cost</option>
							<option value="25">Up to $25</option>
							<option value="40">Up to $40</option>
							<option value="60">Up to $60</option>
						</select>
					</div>
					<div className="field">
						<label htmlFor="sortFilter">Sort by Cost</label>
						<select
							id="sortFilter"
							value={sort}
							onChange={(event) => setSort(event.target.value)}
						>
							<option value="none">None</option>
							<option value="asc">Ascending</option>
							<option value="desc">Descending</option>
						</select>
					</div>
				</div>
			</div>
			<section className="chat-panel" aria-label="Tutor recommender chat">
				<h2>Tutor Recommender Chat</h2>
				<p>
					Tell the assistant what you need, like subject, budget, and
					online or in-person preference.
				</p>
				<div
					className="chat-messages"
					aria-live="polite"
					ref={messagesRef}
				>
					{messages.map((message, index) => (
						<div
							key={index}
							className={`chat-message ${message.role}`}
						>
							{message.text}
						</div>
					))}
				</div>
				<form className="chat-form" onSubmit={submitChat}>
					<input
						ref={inputRef}
						type="text"
						placeholder="Example: I need an online math tutor under $40/hr"
						required
						value={chat}
						disabled={busy}
						onChange={(event) => setChat(event.target.value)}
					/>
					<button type="submit" disabled={busy}>
						Ask Gemini
					</button>
				</form>
				<div
					className={`chat-status ${chatError ? "error" : ""}`}
					aria-live="polite"
				>
					{chatStatus}
				</div>
			</section>
			<div className="tutors">
				{loadError ? (
					<div className="empty">{loadError}</div>
				) : !filtered.length ? (
					<div className="empty">No tutors match your filters.</div>
				) : (
					filtered.map((tutor) => {
						const picked = recommended.includes(tutor.id);
						const bookingUrl = `book-event.html?tutorId=${encodeURIComponent(tutor.id)}&name=${encodeURIComponent(tutor.name)}&subject=${encodeURIComponent(tutor.subjects[0] ?? "")}`;
						return (
							<article
								className={`card ${picked ? "ai-recommended" : ""}`}
								key={tutor.id}
							>
								{picked && (
									<span className="ai-badge">AI Pick</span>
								)}
								<h3>{tutor.name}</h3>
								<div className="meta-row">
									<p className="meta">${tutor.cost}/hr</p>
									<div className="rating">
										<div className="rating-stars">
											{[1, 2, 3, 4, 5].map((score) => (
												<button
													key={score}
													className={`rating-star ${score <= Math.round(tutor.rating) ? "active" : ""}`}
													aria-label={`Rate ${tutor.name} ${score} stars`}
													onClick={() =>
														rate(tutor.id, score)
													}
												>
													★
												</button>
											))}
										</div>
										<span className="rating-value">
											{tutor.ratingCount > 0
												? tutor.rating.toFixed(1)
												: "—"}
										</span>
									</div>
								</div>
								{(tutor.subjects.length
									? tutor.subjects
									: ["general"]
								).map((value) => (
									<span className="tag" key={value}>
										{toTitle(value)}
									</span>
								))}
								{tutor.inPerson && (
									<span className="tag">In-Person</span>
								)}
								{tutor.online && (
									<span className="tag">Online</span>
								)}
								<a
									className="hire-btn"
									href={
										isStudent ? bookingUrl : "sign-in.html"
									}
								>
									{isStudent ? "Book" : "Sign in to Book"}
								</a>
							</article>
						);
					})
				)}
			</div>
		</>
	);
}
