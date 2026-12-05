import type { InvitationDelivery } from "@everyfield/contracts/identity";
import { formatMoment } from "./model.ts";

export type Delivery = InvitationDelivery;

const NOT_SENT: Record<Extract<Delivery, { state: "not_sent" }>["reason"], string> = {
	refused: "The email provider refused it.",
	failed: "The email could not be sent.",
	bounced: "The email bounced.",
	blocked: "This address is blocked after an earlier bounce or complaint.",
};

export function deliveryView(delivery: Delivery, zone: string) {
	switch (delivery.state) {
		case "sending":
			return { status: "measured", label: "Sending", detail: "The email is on its way." } as const;
		case "sent":
			return { status: "positive", label: "Sent", detail: `Email sent ${formatMoment(delivery.at, zone)}.` } as const;
		case "delayed":
			return {
				status: "attention",
				label: "Delayed",
				detail: "The email has not gone out after 10 minutes. You can resend it.",
			} as const;
		case "not_sent":
			return { status: "risk", label: "Not sent", detail: NOT_SENT[delivery.reason] } as const;
	}
}

export const deliveryUndecided = (delivery: Delivery) => delivery.state === "sending" || delivery.state === "delayed";
