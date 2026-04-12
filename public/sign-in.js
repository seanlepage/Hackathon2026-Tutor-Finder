const signInForm = document.getElementById("signInForm");
const signInEmail = document.getElementById("signInEmail");
const signInPassword = document.getElementById("signInPassword");
const signInMessage = document.getElementById("signInMessage");

function setMessage(target, text, type) {
	target.textContent = text;
	target.className = `auth-message ${type}`;
}

async function sha256(value) {
	const encoder = new TextEncoder();
	const data = encoder.encode(value);
	const hashBuffer = await crypto.subtle.digest("SHA-256", data);
	const hashArray = Array.from(new Uint8Array(hashBuffer));
	return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function submitSignIn({ email, password, messageTarget, button }) {
	if (!email.value.trim() || !password.value) {
		setMessage(messageTarget, "Email and password are required.", "error");
		return;
	}

	try {
		button.disabled = true;
		setMessage(messageTarget, "Signing in...", "");

		const passwordHash = await sha256(password.value);

		const response = await fetch("/students/sign-in", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				email: email.value.trim().toLowerCase(),
				passwordHash,
			}),
		});

		const data = await response.json();

		if (!response.ok || !data.success) {
			throw new Error(data.message || "Sign in failed.");
		}

		localStorage.setItem("signedInUser", JSON.stringify(data.account));

		setMessage(
			messageTarget,
			`Welcome ${data.account.firstName}. Sign in successful.`,
			"ok",
		);
		window.location.href = "index.html";
	} catch (error) {
		setMessage(messageTarget, error.message || "Sign in failed.", "error");
	} finally {
		button.disabled = false;
	}
}

signInForm.addEventListener("submit", async (event) => {
	event.preventDefault();
	await submitSignIn({
		email: signInEmail,
		password: signInPassword,
		messageTarget: signInMessage,
		button: signInForm.querySelector('button[type="submit"]'),
	});
});
