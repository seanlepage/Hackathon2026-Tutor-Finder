import { useState } from "react";
import { AccessDenied, Topbar } from "../common.jsx";
import { post, toTitle } from "../common.js";

function dateInputValue(date) {
	return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
		.toISOString()
		.slice(0, 10);
}

export function EventForm({ user, booking }) {
	const params = new URLSearchParams(window.location.search);
	const tutorId = params.get("tutorId");
	const tutorName = params.get("name");
	const bookedSubject = params.get("subject");
	const [date, setDate] = useState("");
	const [hour, setHour] = useState("09");
	const [minute, setMinute] = useState("00");
	const [length, setLength] = useState("60");
	const [message, setMessage] = useState({ text: "", type: "" });
	const [busy, setBusy] = useState(false);

	let denied = null;
	if (booking && !user)
		denied = (
			<AccessDenied
				title="Sign In Required"
				href="sign-in.html"
				link="Sign In"
			>
				You need to be signed in as a student to book a session.
			</AccessDenied>
		);
	else if (booking && !user?.roles?.includes("Student"))
		denied = (
			<AccessDenied
				title="Students Only"
				href="index.html"
				link="Go Home"
			>
				Only students can book tutoring sessions.
			</AccessDenied>
		);
	else if (booking && (!tutorId || !tutorName || !bookedSubject))
		denied = (
			<AccessDenied
				title="Missing Tutor Info"
				href="find-tutor.html"
				link="Browse Tutors"
			>
				Please go back and select a tutor from the browse page.
			</AccessDenied>
		);
	else if (!booking && !user?.roles?.includes("Tutor"))
		denied = (
			<AccessDenied
				title="Tutors Only"
				href="sign-in.html"
				link="Sign In"
			>
				You need to be signed in as a tutor to post availability slots.
			</AccessDenied>
		);

	const start = date ? new Date(`${date}T${hour}:${minute}`) : null;
	const end =
		start && !Number.isNaN(start.getTime())
			? new Date(start.getTime() + Number(length) * 60000)
			: null;
	const format = (value) =>
		value.toLocaleString(undefined, {
			month: "short",
			day: "2-digit",
			hour: "numeric",
			minute: "2-digit",
		});

	async function submit(event) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const subject = booking ? bookedSubject : form.get("subject");
		if (!subject) {
			setMessage({ text: "Please select a subject.", type: "error" });
			return;
		}
		if (!start || !end) {
			setMessage({ text: "Please set start date/time.", type: "error" });
			return;
		}
		if (end <= start) {
			setMessage({
				text: "End time must be after start time.",
				type: "error",
			});
			return;
		}
		setBusy(true);
		setMessage({
			text: booking ? "Booking your session..." : "Posting your slot...",
			type: "",
		});
		try {
			await post("/events", {
				tutorId: booking ? tutorId : user._id,
				...(booking ? { studentId: user._id } : {}),
				subject,
				startTime: start.toISOString(),
				endTime: end.toISOString(),
				location: form.get("location"),
				notes: form.get("notes").trim(),
			});
			setMessage({
				text: booking
					? "Booking request sent. Status is pending until the tutor accepts."
					: "Slot posted successfully!",
				type: "ok",
			});
			window.setTimeout(() => {
				window.location.href = "index.html";
			}, 1500);
		} catch (error) {
			setMessage({
				text: error.message || "Something went wrong.",
				type: "error",
			});
			setBusy(false);
		}
	}

	return (
		<div className="page-shell">
			<Topbar>
				<a
					className="ghost-link"
					href={booking ? "find-tutor.html" : "index.html"}
				>
					{booking ? "Back to Tutors" : "Back Home"}
				</a>
			</Topbar>
			<main className="create-layout">
				{denied || (
					<>
						<section className="intro-panel">
							<h1>
								{booking
									? "Book a Session"
									: "Post an Availability Slot"}
							</h1>
							<p>
								{booking
									? "You're booking a tutoring session. The tutor and subject are pre-filled — just choose a time, location, and add any notes for your tutor."
									: "Let students know when you're available. Fill in the details below and your slot will be listed publicly for students to claim."}
							</p>
							{booking ? (
								<ul>
									<li>
										Pick a time that works for both of you.
									</li>
									<li>
										Add notes to let the tutor know what you
										need help with.
									</li>
									<li>
										You can cancel from your schedule on the
										home page.
									</li>
								</ul>
							) : (
								<ul>
									<li>
										Students can claim one slot at a time.
									</li>
									<li>
										You can cancel a slot at any time from
										your schedule.
									</li>
									<li>
										Slots are visible to all students once
										posted.
									</li>
								</ul>
							)}
						</section>
						<section className="form-panel">
							<form
								className="event-form"
								onSubmit={submit}
								noValidate
							>
								{booking ? (
									<>
										<label htmlFor="tutorName">Tutor</label>
										<input
											id="tutorName"
											value={tutorName || ""}
											readOnly
										/>
										<label htmlFor="subject">Subject</label>
										<input
											id="subject"
											value={toTitle(bookedSubject)}
											readOnly
										/>
									</>
								) : (
									<>
										<label htmlFor="subject">Subject</label>
										<select
											id="subject"
											name="subject"
											defaultValue=""
											required
										>
											<option value="" disabled>
												Select a subject
											</option>
											{[
												"math",
												"science",
												"english",
												"history",
												"programming",
												"other",
											].map((item) => (
												<option value={item} key={item}>
													{toTitle(item)}
												</option>
											))}
										</select>
									</>
								)}
								<label htmlFor="startDate">Start Date</label>
								<input
									id="startDate"
									type="date"
									min={dateInputValue(new Date())}
									value={date}
									onChange={(event) =>
										setDate(event.target.value)
									}
									required
								/>
								<label htmlFor="startHour">Start Time</label>
								<div className="time-picker">
									<select
										id="startHour"
										aria-label="Start hour"
										value={hour}
										onChange={(event) =>
											setHour(event.target.value)
										}
									>
										{Array.from(
											{ length: 24 },
											(_, index) =>
												String(index).padStart(2, "0"),
										).map((value) => (
											<option key={value} value={value}>
												{value}
											</option>
										))}
									</select>
									<span>:</span>
									<select
										aria-label="Start minute"
										value={minute}
										onChange={(event) =>
											setMinute(event.target.value)
										}
									>
										{["00", "15", "30", "45"].map(
											(value) => (
												<option
													key={value}
													value={value}
												>
													{value}
												</option>
											),
										)}
									</select>
								</div>
								<label htmlFor="sessionLength">
									Session Length
								</label>
								<select
									id="sessionLength"
									value={length}
									onChange={(event) =>
										setLength(event.target.value)
									}
								>
									{[30, 45, 60, 90, 120].map((value) => (
										<option key={value} value={value}>
											{value} minutes
										</option>
									))}
								</select>
								<p
									className="session-end-notice"
									aria-live="polite"
								>
									{end
										? `Session starts ${format(start)} and ends ${format(end)}.`
										: "Select a start date and time to see when your session will end."}
								</p>
								<label>Location</label>
								<div className="location-picker">
									<label className="location-option">
										<input
											type="radio"
											name="location"
											value="online"
											defaultChecked
										/>
										<span>Online</span>
									</label>
									<label className="location-option">
										<input
											type="radio"
											name="location"
											value="inperson"
										/>
										<span>In-Person</span>
									</label>
								</div>
								<label htmlFor="notes">
									Notes{" "}
									<span className="optional">(optional)</span>
								</label>
								<textarea
									id="notes"
									name="notes"
									rows="3"
									placeholder={
										booking
											? "What do you need help with? Any topics to focus on?"
											: "Any extra info for students e.g. bring your textbook, meet at the library..."
									}
								/>
								<p
									className={`form-message ${message.type}`}
									aria-live="polite"
								>
									{message.text}
								</p>
								<button type="submit" disabled={busy}>
									{booking ? "Confirm Booking" : "Post Slot"}
								</button>
							</form>
						</section>
					</>
				)}
			</main>
		</div>
	);
}
