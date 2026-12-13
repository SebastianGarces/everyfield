"use client";

import { Button } from "@everyfield/ui/controls";
import { useState } from "react";
import { createRead, useRead } from "../../../components/read";

const messages = {
	checking: "Checking this device…",
	unavailable:
		"This browser can’t receive reminders. Try Chrome on Android, or add Everyfield to your Home Screen on iPhone and open it there.",
	denied:
		"Notifications are blocked. Allow notifications for Everyfield in your device or browser settings, then check again.",
	dismissed: "You didn’t allow notifications. Turn on reminders to ask again.",
	failed: "We couldn’t confirm your reminder settings. Check your connection and try again.",
	off: "Get a notification when a task you asked Evry to remind you about is due.",
	on: "Reminders are on while you’re signed in on this device.",
	paused: "Reminders are paused. Turn on Tasks due under In Everyfield below.",
};
type State = { status: keyof typeof messages; key?: string };

async function request(account: string, subscription: PushSubscription | null, enabled?: boolean) {
	const response = await fetch("/api/reminders", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ account, action: enabled === undefined ? "check" : "save", subscription, enabled }),
	});
	if (!response.ok) throw Error("reminders");
	const data = await response.json();
	if (
		typeof data.enabled !== "boolean" ||
		(enabled === undefined ? typeof data.publicKey !== "string" : enabled !== data.enabled)
	)
		throw Error("reminders");
	return data;
}

async function loadDevice(account: string): Promise<State> {
	if (
		!window.isSecureContext ||
		!("serviceWorker" in navigator) ||
		!("PushManager" in window) ||
		!("Notification" in window) ||
		!("showNotification" in ServiceWorkerRegistration.prototype)
	)
		return { status: "unavailable" };
	if (Notification.permission === "denied") return { status: "denied" };
	const registration = await navigator.serviceWorker.getRegistration("/");
	const subscription = await registration?.pushManager.getSubscription();
	const result = await request(account, subscription ?? null);
	return { status: result.enabled && Notification.permission === "granted" ? "on" : "off", key: result.publicKey };
}
const check = createRead((account: string) => loadDevice(account), { failed: (): State => ({ status: "failed" }) });

export function PhoneReminders({ account, due }: { account: string; due: boolean }) {
	const read = useRead(check, account);
	const [busy, setBusy] = useState(false);
	const state = read.value ?? { status: "checking" };
	const enabled = state.status === "on";
	const retry = state.status === "failed" || state.status === "denied";
	async function toggle() {
		if (retry) {
			read.reload();
			return;
		}
		setBusy(true);
		try {
			if (!enabled) {
				const permission = await Notification.requestPermission();
				if (permission !== "granted") {
					read.patch(() => ({ status: permission === "denied" ? "denied" : "dismissed", key: state.key }));
					return;
				}
				await navigator.serviceWorker.register("/reminders.js");
			}
			const registration = await navigator.serviceWorker.ready;
			const sub = enabled
				? await registration.pushManager.getSubscription()
				: await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: state.key });
			if (!sub) throw Error("subscription");
			await request(account, sub, !enabled);
			if (enabled) await sub.unsubscribe();
			read.patch(() => ({ status: enabled ? "off" : "on", key: state.key }));
		} catch {
			read.patch(() => ({ status: Notification.permission === "denied" ? "denied" : "failed" }));
		} finally {
			setBusy(false);
		}
	}
	return (
		<section aria-labelledby="phone-title" className="flex flex-col items-start gap-2 py-4">
			<h3 id="phone-title" className="text-md font-medium text-ink">
				Evry reminders on this device
			</h3>
			<p role="status" className="text-sm text-text-2">
				{messages[enabled && !due ? "paused" : state.status]}
			</p>
			{state.status !== "unavailable" && state.status !== "checking" ? (
				<Button size="sm" variant="secondary" disabled={busy || read.reloading} onClick={toggle}>
					{busy ? "Saving…" : retry ? "Check again" : enabled ? "Turn off reminders" : "Turn on reminders"}
				</Button>
			) : null}
		</section>
	);
}
