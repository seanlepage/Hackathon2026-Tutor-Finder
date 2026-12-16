import { signOut } from "./common.js";

export function Navbar({ user, showSignUp = false }) {
	return (
		<div className="navbar">
			<div className="nav-links">
				<a href="index.html">Home</a>
				<a href="find-tutor.html">Find Tutor</a>
				<a href="account.html">Account</a>
				{!showSignUp && user?.roles?.includes("Tutor") && (
					<a href="create-event.html">Post a Slot</a>
				)}
			</div>
			<div className="nav-auth">
				{user ? (
					<>
						<span id="userGreeting">Hi, {user.firstName}</span>
						<a
							href="#"
							onClick={(event) => {
								event.preventDefault();
								signOut();
							}}
						>
							Sign Out
						</a>
					</>
				) : (
					<>
						{showSignUp && <a href="sign-up.html">Sign Up</a>}
						<a href="sign-in.html">Sign In</a>
					</>
				)}
			</div>
		</div>
	);
}

export function Topbar({ children }) {
	return (
		<header className="topbar">
			<a className="brand" href="index.html">
				FindTutor
			</a>
			<div className="topbar-actions">{children}</div>
		</header>
	);
}

export function AccessDenied({ title, children, href, link }) {
	return (
		<div className="access-denied">
			<h2>{title}</h2>
			<p>{children}</p>
			<br />
			<a href={href}>{link}</a>
		</div>
	);
}
