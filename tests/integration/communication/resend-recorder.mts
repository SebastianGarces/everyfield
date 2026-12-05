import { deliveryTransport, type CaptureOptions } from "../../../apps/web/src/server/mail/transport.ts";
import type { Database } from "../../../packages/db/src/client.ts";
import { unusedOutbox } from "../../support/unused-outbox.mts";

export type Recorded = { method: string; path: string; idempotencyKey: string | null; body: unknown };
export type SentEmail = {
	from: string;
	to: string[];
	subject: string;
	html: string;
	text: string;
	scheduled_at?: string;
	headers?: Record<string, string>;
};
export type Recorder = ReturnType<typeof resendRecorder>;
type Held = { id: string; to: string; scheduledAt: string | null; lastEvent: string };
type Fault = "fail" | "drop";

const isEmail = (entry: unknown): entry is SentEmail =>
	typeof entry === "object" &&
	entry !== null &&
	"to" in entry &&
	Array.isArray(entry.to) &&
	["from", "subject", "html", "text"].every((field) => typeof Reflect.get(entry, field) === "string");
export function emailsIn({ body }: Recorded): SentEmail[] {
	if (!Array.isArray(body) || !body.every(isEmail)) throw new Error("the request holds no batch of emails");
	return body;
}

export function resendRecorder(
	env: Readonly<Record<string, string | undefined>> = process.env,
	capture: CaptureOptions = {
		settle: async () => {
			throw new Error("a provider transport never settles captures");
		},
	},
	outbox: Database = unusedOutbox,
) {
	const requests: Recorded[] = [];
	const emails = new Map<string, Held>();
	const faults = new Map<string, Fault>();
	let batch: "accept" | "refuse" | "error" | ((index: number) => boolean) = "accept";
	let next = 0;

	const json = (status: number, body: unknown) => Response.json(body, { status });

	async function fetchFake(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
		const url = new URL(String(input));
		const method = init.method ?? "GET";
		const headers = new Headers(init.headers);
		const body = typeof init.body === "string" ? JSON.parse(init.body) : null;
		requests.push({ method, path: url.pathname, idempotencyKey: headers.get("Idempotency-Key"), body });
		if (url.pathname === "/emails/batch" && method === "POST") {
			if (batch === "refuse") return json(422, { message: "invalid" });
			if (batch === "error") return json(500, { message: "unavailable" });
			const accepts = batch;
			const data = (body as { to: string[]; scheduled_at?: string }[]).map((entry, index) => {
				if (typeof accepts === "function" && !accepts(index)) return {};
				const id = `re-${++next}`;
				emails.set(id, {
					id,
					to: entry.to[0]!,
					scheduledAt: entry.scheduled_at ?? null,
					lastEvent: entry.scheduled_at ? "scheduled" : "sent",
				});
				return { id };
			});
			return json(200, { data });
		}
		if (url.pathname === "/emails" && method === "POST") {
			const entry = body as { to: string };
			const id = `re-${++next}`;
			emails.set(id, { id, to: entry.to, scheduledAt: null, lastEvent: "sent" });
			return json(200, { id });
		}
		const match = url.pathname.match(/^\/emails\/([^/]+)(\/cancel)?$/);
		const email = match ? emails.get(decodeURIComponent(match[1]!)) : undefined;
		if (!match || !email) return json(404, { message: "not found" });
		if (method === "GET")
			return json(200, {
				object: "email",
				id: email.id,
				last_event: email.lastEvent,
				scheduled_at: email.scheduledAt?.replace("T", " ").replace("Z", "+00") ?? null,
			});
		const fault = faults.get(email.id);
		if (fault === "drop") throw new Error("timeout");
		if (fault === "fail") return json(500, { message: "unavailable" });
		if (email.lastEvent !== "scheduled") return json(422, { message: "This email cannot be changed" });
		if (match[2] && method === "POST") email.lastEvent = "canceled";
		else if (method === "PATCH") email.scheduledAt = (body as { scheduled_at: string }).scheduled_at;
		else return json(405, { message: "method" });
		return json(200, { object: "email", id: email.id });
	}

	const transport = deliveryTransport(
		{
			keys: {
				encryptionKey: Buffer.alloc(32, 7),
				addressKey: Buffer.alloc(32, 9),
				from: "church@resend.dev",
				origin: "https://app.example.test",
				optOutKeys: null,
			},
			apiKey: "re_test_key",
			outbox,
		},
		fetchFake as typeof fetch,
		capture,
		env,
	);

	return {
		transport,
		fetch: fetchFake as typeof fetch,
		requests,
		emails,
		batch(mode: typeof batch) {
			batch = mode;
		},
		fault(id: string, kind: Fault | null) {
			if (kind) faults.set(id, kind);
			else faults.delete(id);
		},
		wentOut(id: string) {
			emails.get(id)!.lastEvent = "delivered";
		},
		take() {
			return requests.splice(0, requests.length);
		},
	};
}
