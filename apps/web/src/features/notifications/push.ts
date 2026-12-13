import "server-only";
import { createECDH, hkdfSync } from "node:crypto";
import { SITE_URL } from "../../site.ts";
import webPush from "web-push";
import type { PhoneSender } from "@everyfield/domain/notifications";
import { serverConfig } from "../../server/config.ts";

export function pushKeys() {
	const pair = createECDH("prime256v1");
	pair.setPrivateKey(
		Buffer.from(hkdfSync("sha256", serverConfig().IDENTITY_SECRET, "", "Everyfield Web Push VAPID v1", 32)),
	);
	return {
		publicKey: pair.getPublicKey().toString("base64url"),
		privateKey: pair.getPrivateKey().toString("base64url"),
		subject: SITE_URL,
	};
}

export const sendPhone: PhoneSender = async (subscription, id) => {
	const request = webPush.generateRequestDetails(subscription, id, {
		vapidDetails: pushKeys(),
		TTL: 300,
		urgency: "high",
		topic: id.replaceAll("-", ""),
	});
	const response = await fetch(subscription.endpoint, {
		method: "POST",
		headers: request.headers,
		body: new Uint8Array(request.body),
		redirect: "error",
		signal: AbortSignal.timeout(5000),
	});
	if (response.status === 410 || response.status === 404) return "gone";
	return response.ok ? "accepted" : "retry";
};
