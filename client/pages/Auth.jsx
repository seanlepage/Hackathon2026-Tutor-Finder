import { useState } from "react";
import { Topbar } from "../common.jsx";
import { post, sha256 } from "../common.js";

export function SignIn() {
	const [message, setMessage] = useState({ text: "", type: "" });
	const [busy, setBusy] = useState(false);

	async function submit(event) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const email = form.get("email").trim().toLowerCase();
		const password = form.get("password");
		if (!email || !password) {
			setMessage({
				text: "Email and password are required.",
				type: "error",
			});
			return;
		}
		setBusy(true);
		setMessage({ text: "Signing in...", type: "" });
		try {
			const data = await post("/students/sign-in", {
				email,
				passwordHash: await sha256(password),
			});
			localStorage.setItem("signedInUser", JSON.stringify(data.account));
			window.location.href = "index.html";
		} catch (error) {
			setMessage({
				text: error.message || "Sign in failed.",
				type: "error",
			});
			setBusy(false);
		}
	}

	return (
		<div className="page-shell">
			<Topbar>
				<a className="back-link" href="index.html">
					Back Home
				</a>
			</Topbar>
			<main className="signin-layout">
				<section className="panel tutor-panel">
					<h1>Sign In</h1>
					<p className="panel-copy">Sign in to your account.</p>
					<form className="signin-form" onSubmit={submit}>
						<label htmlFor="signInEmail">Email</label>
						<input
							id="signInEmail"
							type="email"
							name="email"
							placeholder="you@email.com"
							required
						/>
						<label htmlFor="signInPassword">Password</label>
						<input
							id="signInPassword"
							type="password"
							name="password"
							placeholder="Enter your password"
							required
						/>
						<p
							className={`auth-message ${message.type}`}
							aria-live="polite"
						>
							{message.text}
						</p>
						<button type="submit" disabled={busy}>
							Sign In
						</button>
						<p className="auth-switch">
							No account yet?{" "}
							<a href="sign-up.html">Create one</a>
						</p>
					</form>
				</section>
			</main>
		</div>
	);
}

export function SignUp() {
	const [student, setStudent] = useState(true);
	const [tutor, setTutor] = useState(false);
	const [inPerson, setInPerson] = useState(false);
	const [online, setOnline] = useState(true);
	const [message, setMessage] = useState({ text: "", type: "" });
	const [busy, setBusy] = useState(false);

	async function submit(event) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const name = form.get("fullName").trim();
		const password = form.get("password");
		const subjects = form
			.get("subjects")
			.split(",")
			.map((subject) => subject.trim())
			.filter(Boolean);
		const rate = Number(form.get("hourlyRate"));
		let error = "";
		if (!student && !tutor) error = "Select one role: Student or Tutor.";
		else if (!name) error = "Full name is required.";
		else if (password !== form.get("confirmPassword"))
			error = "Passwords do not match.";
		else if (password.length < 8)
			error = "Use at least 8 characters for your password.";
		else if (tutor && !subjects.length)
			error = "Add at least one subject for a tutor account.";
		else if (tutor && (!Number.isFinite(rate) || rate <= 0))
			error = "Hourly rate must be a positive number.";
		else if (tutor && !inPerson && !online)
			error =
				"Select at least one availability option for tutor accounts.";
		if (error) {
			setMessage({ text: error, type: "error" });
			return;
		}
		setBusy(true);
		setMessage({ text: "Creating your account...", type: "" });
		try {
			const parts = name.split(/\s+/);
			const payload = {
				firstName: parts[0],
				lastName: parts.slice(1).join(" ") || "User",
				email: form.get("email").trim().toLowerCase(),
				passwordHash: await sha256(password),
				program: form.get("gradeLevel").trim() || "Undeclared",
				roles: [
					...(student ? ["Student"] : []),
					...(tutor ? ["Tutor"] : []),
				],
				subjects: tutor ? subjects : [],
				inPerson: tutor && inPerson,
				online: tutor && online,
				hourlyRate: tutor ? rate : 0,
			};
			const data = await post(
				tutor && !student ? "/students/tutors" : "/students",
				payload,
			);
			const account = data.student || data.tutor;
			if (!account)
				throw new Error(
					"Account was created, but sign-in data is missing.",
				);
			localStorage.setItem("signedInUser", JSON.stringify(account));
			window.location.href = "index.html";
		} catch (error) {
			setMessage({
				text: error.message || "Could not create account.",
				type: "error",
			});
			setBusy(false);
		}
	}

	function changeTutor(checked) {
		setTutor(checked);
		setMessage({ text: "", type: "" });
		if (!checked) {
			setInPerson(false);
			setOnline(true);
		}
	}

	return (
		<div className="page-shell">
			<Topbar>
				<a className="ghost-link" href="index.html">
					Back Home
				</a>
				<a className="ghost-link" href="sign-in.html">
					Sign In
				</a>
			</Topbar>
			<main className="signup-layout">
				<section className="intro-panel">
					<h1>Create your account</h1>
					<p>
						One form for everyone. Pick your role and we will tailor
						your profile setup.
					</p>
					<ul>
						<li>
							Students can find and book the right tutor quickly.
						</li>
						<li>Tutors can build profiles and manage sessions.</li>
						<li>You can always switch or add details later.</li>
					</ul>
				</section>
				<section className="form-panel">
					<form className="signup-form" onSubmit={submit} noValidate>
						<label htmlFor="fullName">Full Name</label>
						<input
							id="fullName"
							name="fullName"
							type="text"
							placeholder="Your full name"
							required
						/>
						<label htmlFor="email">Email</label>
						<input
							id="email"
							name="email"
							type="email"
							placeholder="you@email.com"
							required
						/>
						<fieldset className="role-picker">
							<legend>I am a</legend>
							<label className="role-option">
								<input
									type="checkbox"
									checked={student}
									onChange={(event) => {
										setStudent(event.target.checked);
										setMessage({ text: "", type: "" });
									}}
								/>
								<span>Student</span>
							</label>
							<label className="role-option">
								<input
									type="checkbox"
									checked={tutor}
									onChange={(event) =>
										changeTutor(event.target.checked)
									}
								/>
								<span>Tutor</span>
							</label>
						</fieldset>
						<div
							className={`role-fields ${student ? "" : "hidden"}`}
						>
							<label htmlFor="gradeLevel">
								Student: Grade Level
							</label>
							<input
								id="gradeLevel"
								name="gradeLevel"
								type="text"
								placeholder="e.g., Grade 10 / College"
								required={student}
							/>
							<label htmlFor="learningGoals">
								Student: Learning Goals
							</label>
							<textarea
								id="learningGoals"
								name="learningGoals"
								rows="3"
								placeholder="What do you want help with?"
								required={student}
							/>
						</div>
						<div className={`role-fields ${tutor ? "" : "hidden"}`}>
							<label htmlFor="subjects">Tutoring: Subjects</label>
							<input
								id="subjects"
								name="subjects"
								type="text"
								placeholder="Math, Science, English"
								required={tutor}
							/>
							<label htmlFor="hourlyRate">
								Tutoring: Hourly Rate (USD)
							</label>
							<input
								id="hourlyRate"
								name="hourlyRate"
								type="number"
								min="1"
								step="1"
								placeholder="40"
								required={tutor}
							/>
							<fieldset className="role-picker">
								<legend>Tutoring: Availability</legend>
								<label className="role-option">
									<input
										type="checkbox"
										checked={inPerson}
										onChange={(event) =>
											setInPerson(event.target.checked)
										}
									/>
									<span>In Person</span>
								</label>
								<label className="role-option">
									<input
										type="checkbox"
										checked={online}
										onChange={(event) =>
											setOnline(event.target.checked)
										}
									/>
									<span>Online</span>
								</label>
							</fieldset>
						</div>
						<label htmlFor="password">Password</label>
						<input
							id="password"
							name="password"
							type="password"
							placeholder="Create a password"
							required
						/>
						<label htmlFor="confirmPassword">
							Confirm Password
						</label>
						<input
							id="confirmPassword"
							name="confirmPassword"
							type="password"
							placeholder="Confirm your password"
							required
						/>
						<p
							className={`form-message ${message.type}`}
							aria-live="polite"
						>
							{message.text}
						</p>
						<button type="submit" disabled={busy}>
							Create Account
						</button>
					</form>
				</section>
			</main>
		</div>
	);
}
