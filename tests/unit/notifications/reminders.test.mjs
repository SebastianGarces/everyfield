import "../../support/check-local.mts";
import assert from "node:assert/strict";
import test from "node:test";

test("INV-phone: only a confirmed push shows a reminder and clicking opens that delivery", async (t) => {
	const handlers = new Map();
	const showNotification = t.mock.fn();
	const openWindow = t.mock.fn();
	globalThis.self = {
		addEventListener: (name, handler) => handlers.set(name, handler),
		registration: { showNotification },
		clients: { openWindow },
	};
	globalThis.Notification = { permission: "granted" };
	t.after(() => {
		delete globalThis.self;
		delete globalThis.Notification;
	});
	t.mock.method(globalThis, "fetch", async (url, init) => {
		assert.equal(url, "/api/reminders");
		assert.equal(init.method, "POST");
		return Response.json({ show: JSON.parse(init.body).receive === "a/b" });
	});
	await import("../../../apps/web/public/reminders.js");

	const push = (id) => new Promise((waitUntil) => handlers.get("push")({ data: { text: () => id }, waitUntil }));
	await push("expired");
	assert.equal(showNotification.mock.callCount(), 0);
	await push("a/b");
	assert.equal(showNotification.mock.callCount(), 1);
	const [title, options] = showNotification.mock.calls[0].arguments;
	assert.equal(title, "Everyfield");
	assert.deepEqual(options, { body: "You have a reminder from Evry.", tag: "a/b", data: "a/b" });

	const close = t.mock.fn();
	await new Promise((waitUntil) =>
		handlers.get("notificationclick")({ notification: { ...options, close }, waitUntil }),
	);
	assert.equal(close.mock.callCount(), 1);
	assert.deepEqual(
		openWindow.mock.calls.map((call) => call.arguments),
		[["/api/reminders?open=a%2Fb"]],
	);
});
