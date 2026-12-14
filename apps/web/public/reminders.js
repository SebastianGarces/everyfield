self.addEventListener("push", (event) => {
	const id = event.data?.text();
	if (!id || Notification.permission !== "granted") return;
	event.waitUntil(
		(async () => {
			const response = await fetch("/api/reminders", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ receive: id }),
			});
			if (response.ok && (await response.json()).show)
				await self.registration.showNotification("Everyfield", {
					body: "You have a reminder from Evry.",
					tag: id,
					data: id,
				});
		})(),
	);
});
self.addEventListener("notificationclick", (event) => {
	event.notification.close();
	event.waitUntil(self.clients.openWindow("/api/reminders?open=" + encodeURIComponent(event.notification.data)));
});
