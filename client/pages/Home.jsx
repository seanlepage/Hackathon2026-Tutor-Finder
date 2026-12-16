import { useCallback, useEffect, useState } from "react";
import { Navbar } from "../common.jsx";
import {
	formatDateTime,
	formatLocation,
	post,
	request,
	toTitle,
} from "../common.js";

export function Home({ user }) {
	const isTutor = user?.roles?.includes("Tutor");
	const isStudent = user?.roles?.includes("Student");
	const [events, setEvents] = useState([]);
	const [message, setMessage] = useState("Loading...");

	const loadEvents = useCallback(async () => {
		setMessage("Loading...");
		try {
			const data = await request(
				isTutor
					? `/events?tutorId=${user._id}`
					: "/events?available=true",
			);
			const visible = isTutor
				? data.events.filter((event) => event.status === "available")
				: data.events;
			setEvents(visible);
			setMessage(
				visible.length
					? ""
					: isTutor
						? 'You have no open posted slots right now. Click "Post a Slot" above to create one.'
						: "No slots available right now. Check back soon!",
			);
		} catch (error) {
			console.error("Failed to load events:", error);
			setEvents([]);
			setMessage("Failed to load events. Is the server running?");
		}
	}, [isTutor, user]);

	useEffect(() => {
		loadEvents();
	}, [loadEvents]);

	async function changeSlot(id, action) {
		if (
			action === "cancel" &&
			!window.confirm("Are you sure you want to cancel this slot?")
		)
			return;
		try {
			await post(
				`/events/${id}/${action}`,
				action === "claim" ? { studentId: user._id } : undefined,
			);
			await loadEvents();
		} catch (error) {
			window.alert(error.message || `Could not ${action} slot.`);
		}
	}

	return (
		<>
			<header className="home-header">
				<h1>John Abbott College Official Finder of Tutors</h1>
				<h3>JAC-OFT</h3>
			</header>
			<main>
				<Navbar user={user} />
				<section className="about">
					<h2>About JAC-OFT</h2>
					<div className="accent-line" />
					<p>
						JAC-OFT is a platform designed to connect students at
						John Abbott College with qualified tutors. Whether
						you're struggling with a specific subject or just need
						some extra help, JAC-OFT makes it easy to find the right
						tutor for you.
					</p>
				</section>
				<section className="events-section">
					<div className="events-header">
						<h2>
							{isTutor
								? "My Availability Slots"
								: "Available Slots"}
						</h2>
						<p className="events-subtitle">
							{isTutor
								? "Manage the slots you've posted for students."
								: isStudent
									? "Browse open tutoring slots and claim one that works for you."
									: "Sign in to claim a slot."}
						</p>
					</div>
					<div className="events-list">
						{message && <p className="events-empty">{message}</p>}
						{!message &&
							events.map((event) => (
								<article className="event-card" key={event._id}>
									<div className="event-card-top">
										<span className="event-subject">
											{toTitle(event.subject)}
										</span>
										<span className="event-status status-available">
											Available
										</span>
									</div>
									<p className="event-time">
										🕐 {formatDateTime(event.startTime)} →{" "}
										{formatDateTime(event.endTime)}
									</p>
									<p className="event-location">
										📍 {formatLocation(event.location)}
									</p>
									{event.notes && (
										<p className="event-notes">
											{event.notes}
										</p>
									)}
									<div className="event-actions">
										{!isTutor && isStudent && (
											<button
												className="event-btn claim-btn"
												onClick={() =>
													changeSlot(
														event._id,
														"claim",
													)
												}
											>
												Claim Slot
											</button>
										)}
										{isTutor && (
											<button
												className="event-btn cancel-btn"
												onClick={() =>
													changeSlot(
														event._id,
														"cancel",
													)
												}
											>
												Cancel
											</button>
										)}
									</div>
								</article>
							))}
					</div>
				</section>
			</main>
		</>
	);
}
