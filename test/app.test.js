import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import app from "../src/app.js";

let server;
let base;

before(async () => {
	await new Promise((resolve) => {
		server = app.listen(0, "127.0.0.1", resolve);
	});
	base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
	await new Promise((resolve, reject) => {
		server.close((error) => (error ? reject(error) : resolve()));
	});
});

test("existing page URLs serve the built React app", async () => {
	let stylesheet;
	const paths = [
		"/",
		"/index.html",
		"/find-tutor.html",
		"/account.html",
		"/sign-in.html",
		"/sign-up.html",
		"/book-event.html?tutorId=123",
		"/create-event.html",
	];
	for (const path of paths) {
		const response = await fetch(base + path);
		assert.equal(response.status, 200, path);
		assert.match(response.headers.get("content-type"), /text\/html/);
		const html = await response.text();
		assert.match(html, /<div id="root"><\/div>/);
		assert.match(html, /<script type="module"/);
		const match = html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"/);
		assert.ok(match, `${path} must load the shared stylesheet`);
		if (stylesheet) assert.equal(match[1], stylesheet, path);
		stylesheet = match[1];
	}
	const css = await fetch(base + stylesheet);
	assert.equal(css.status, 200);
	assert.match(css.headers.get("content-type"), /text\/css/);
});

test("API errors and unknown URLs do not become React pages", async () => {
	const invalidEvent = await fetch(`${base}/events/not-an-id`);
	assert.equal(invalidEvent.status, 400);
	assert.equal((await invalidEvent.json()).success, false);

	const missing = await fetch(`${base}/not-a-page`);
	assert.equal(missing.status, 404);
	assert.deepEqual(await missing.json(), { message: "Resource not found" });
});
