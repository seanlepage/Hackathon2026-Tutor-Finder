import { useCallback, useEffect, useState } from "react";
import { AccessDenied, Topbar } from "../common.jsx";
import {
	formatDateTime,
	formatLocation,
	post,
	request,
	signOut,
	toTitle,
} from "../common.js";

function AppointmentList({ events, empty, user, names, onAccept, showAccept }) {
	if (!events.length) return <div className="empty">{empty}</div>;
	return events.map((event) => {
		const status = {
			available: ["Open", "status-available"],
			pending: ["Pending", "status-pending"],
			unavailable: ["Booked", "status-unavailable"],
			cancelled: ["Cancelled", "status-cancelled"],
		}[event.status] || ["Cancelled", "status-cancelled"];
		let counterparty = "";
		if (event.studentId === user._id)
			counterparty = `Tutor: ${names.get(event.tutorId) || "Unknown Tutor"}`;
		else if (event.tutorId === user._id)
			counterparty = event.studentId
				? `Student: ${names.get(event.studentId) || "Unknown Student"}`
				: "No student booked yet";
		return (
			<article className="appointment-card" key={event._id}>
				<div className="appointment-header">
					<span className="appointment-subject">
						{toTitle(event.subject)}
					</span>
					<span className={`appointment-status ${status[1]}`}>
						{status[0]}
					</span>
				</div>
				<p className="appointment-meta">
					{formatDateTime(event.startTime)} -&gt;{" "}
					{formatDateTime(event.endTime)}
				</p>
				<p className="appointment-meta">
					Location: {formatLocation(event.location)}
				</p>
				{counterparty && (
					<p className="appointment-meta">{counterparty}</p>
				)}
				{event.notes && (
					<p className="appointment-note">{event.notes}</p>
				)}
				{showAccept && event.status === "pending" && (
					<div className="appointment-actions">
						<button
							className="appointment-btn accept-btn"
							onClick={() => onAccept(event._id)}
						>
							Accept Booking
						</button>
					</div>
				)}
			</article>
		);
	});
}

export function Account({ user }) {
	const isTutor = Boolean(user?.roles?.includes("Tutor"));
	const [appointments, setAppointments] = useState(null);
	const [error, setError] = useState("");

	const load = useCallback(async () => {
		if (!user) return;
		setError("");
		setAppointments(null);
		try {
			const [studentData, peopleData, tutorData] = await Promise.all([
				request(`/events?studentId=${user._id}`),
				request("/students"),
				isTutor
					? request(`/events?tutorId=${user._id}`)
					: Promise.resolve({ events: [] }),
			]);
			const sort = (events) =>
				events
					.slice()
					.sort(
						(a, b) => new Date(a.startTime) - new Date(b.startTime),
					);
			setAppointments({
				student: sort(studentData.events),
				tutoring: sort(
					tutorData.events.filter(
						(event) =>
							event.status === "unavailable" ||
							event.status === "pending",
					),
				),
				open: sort(
					tutorData.events.filter(
						(event) => event.status === "available",
					),
				),
				names: new Map(
					peopleData.students.map((person) => [
						String(person._id),
						`${person.firstName} ${person.lastName}`,
					]),
				),
			});
		} catch (err) {
			console.error("Failed to load account appointments:", err);
			setError("Could not load your appointments. Please try again.");
		}
	}, [user, isTutor]);
	useEffect(() => {
		load();
	}, [load]);

	async function accept(id) {
		try {
			await post(`/events/${id}/accept`, { tutorId: user._id });
			await load();
		} catch (err) {
			window.alert(err.message || "Could not accept booking.");
		}
	}

	function list(events, empty, showAccept = false) {
		if (error) return <div className="empty">{error}</div>;
		if (!appointments) return <div className="empty">Loading...</div>;
		return (
			<AppointmentList
				events={events}
				empty={empty}
				user={user}
				names={appointments.names}
				onAccept={accept}
				showAccept={showAccept}
			/>
		);
	}

	return (
		<div className="page-shell">
			<Topbar>
				<a className="ghost-link" href="index.html">
					Back Home
				</a>
				{user && (
					<a
						className="ghost-link"
						href="#"
						onClick={(event) => {
							event.preventDefault();
							signOut("sign-in.html");
						}}
					>
						Sign Out
					</a>
				)}
			</Topbar>
			<main className="account-layout">
				{!user ? (
					<AccessDenied
						title="Sign In Required"
						href="sign-in.html"
						link="Sign In"
					>
						Please sign in to view your account appointments.
					</AccessDenied>
				) : (
					<>
						<section className="summary-panel">
							<h1>{user.firstName}'s Account</h1>
							<p>
								{isTutor
									? "Review your learning sessions, tutoring appointments, and open availability in one place."
									: "Review your learning sessions and upcoming tutoring appointments in one place."}
							</p>
						</section>
						<section className="list-panel">
							<h2>My Tutoring Appointments</h2>
							<p className="section-note">
								Sessions where you are the student.
							</p>
							<div className="cards">
								{list(
									appointments?.student,
									"You have not booked any tutoring appointments yet.",
								)}
							</div>
						</section>
						{isTutor && (
							<>
								<section className="list-panel">
									<h2>Appointments For Tutoring</h2>
									<p className="section-note">
										Sessions where you are the tutor and a
										student has booked.
									</p>
									<div className="cards">
										{list(
											appointments?.tutoring,
											"No students have booked your tutoring slots yet.",
											true,
										)}
									</div>
								</section>
								<section className="list-panel">
									<h2>My Open Sessions</h2>
									<p className="section-note">
										Availability slots you posted that are
										still open.
									</p>
									<div className="cards">
										{list(
											appointments?.open,
											"You do not have any open sessions posted right now.",
										)}
									</div>
								</section>
							</>
						)}
					</>
				)}
			</main>
		</div>
	);
}
