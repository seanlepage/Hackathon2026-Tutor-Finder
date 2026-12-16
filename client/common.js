export function getUser() {
	const stored = localStorage.getItem("signedInUser");
	if (!stored) return null;
	try {
		return JSON.parse(stored);
	} catch (error) {
		console.error("Could not read the signed-in account:", error);
		return null;
	}
}

export function signOut(redirect) {
	localStorage.removeItem("signedInUser");
	if (redirect) window.location.href = redirect;
	else window.location.reload();
}

export async function request(url, options) {
	const response = await fetch(url, options);
	const data = await response.json();
	if (!response.ok || !data.success) {
		throw new Error(data.message || "Request failed. Please try again.");
	}
	return data;
}

export function post(url, body) {
	return request(url, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
}

export async function sha256(value) {
	const hash = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(value),
	);
	return Array.from(new Uint8Array(hash), (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");
}

export function formatDateTime(value) {
	return new Date(value).toLocaleString("en-CA", {
		weekday: "short",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
		hour12: true,
	});
}

export function formatLocation(value) {
	return value === "inperson" ? "In-Person" : "Online";
}

export function toTitle(value) {
	return value ? value.charAt(0).toUpperCase() + value.slice(1) : "General";
}
