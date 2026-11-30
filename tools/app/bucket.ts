import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingHttpHeaders, type Server } from "node:http";

export type BucketKeys = { accessKey: string; secret: string; region: string };

const ALGORITHM = "AWS4-HMAC-SHA256";
const strict = (value: string) =>
	encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
const hmac = (key: string | Buffer, text: string) => createHmac("sha256", key).update(text).digest();
const amzDate = (at: Date) =>
	at
		.toISOString()
		.replace(/[-:]/g, "")
		.replace(/\.\d{3}/, "");
const dateOf = (stamp: string) =>
	new Date(
		`${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}T${stamp.slice(9, 11)}:${stamp.slice(11, 13)}:${stamp.slice(13, 15)}Z`,
	);

function pairs(query: string): [string, string][] {
	return query
		.split("&")
		.filter(Boolean)
		.map((part) => {
			const at = part.indexOf("=");
			const decode = (s: string) => decodeURIComponent(s.replaceAll("+", "%20"));
			return at < 0 ? [decode(part), ""] : [decode(part.slice(0, at)), decode(part.slice(at + 1))];
		});
}

function signature(
	secret: string,
	method: string,
	path: string,
	params: [string, string][],
	headers: IncomingHttpHeaders,
) {
	const get = (name: string) => params.find(([key]) => key === name)?.[1] ?? "";
	const signed = get("X-Amz-SignedHeaders").split(";");
	const query = params
		.filter(([key]) => key !== "X-Amz-Signature")
		.map(([key, value]) => `${strict(key)}=${strict(value)}`)
		.sort()
		.join("&");
	const canonicalHeaders = signed
		.map((name) => {
			const value = headers[name];
			return `${name}:${(Array.isArray(value) ? value.join(",") : (value ?? "")).trim().replace(/\s+/g, " ")}\n`;
		})
		.join("");
	const request = [method, path, query, canonicalHeaders, signed.join(";"), "UNSIGNED-PAYLOAD"].join("\n");
	const [, day, region, service] = get("X-Amz-Credential").split("/");
	const scope = [day, region, service, "aws4_request"].join("/");
	const toSign = [ALGORITHM, get("X-Amz-Date"), scope, createHash("sha256").update(request).digest("hex")].join("\n");
	const key = ["aws4_request"].reduce(
		(k, part) => hmac(k, part),
		[day ?? "", region ?? "", service ?? ""].reduce<Buffer | string>((k, part) => hmac(k, part), `AWS4${secret}`),
	);
	return hmac(key, toSign).toString("hex");
}

export type LinkCheck = "ok" | "unsigned" | "expired" | "bad_signature";

export function checkLink(
	keys: BucketKeys,
	method: string,
	url: string,
	headers: IncomingHttpHeaders,
	now = new Date(),
): LinkCheck {
	const at = url.indexOf("?");
	const path = at < 0 ? url : url.slice(0, at);
	const params = pairs(at < 0 ? "" : url.slice(at + 1));
	const get = (name: string) => params.find(([key]) => key === name)?.[1];
	const given = get("X-Amz-Signature");
	if (get("X-Amz-Algorithm") !== ALGORITHM || !given) return "unsigned";
	const [accessKey, day, region] = (get("X-Amz-Credential") ?? "").split("/");
	const stamp = get("X-Amz-Date") ?? "";
	const expires = Number(get("X-Amz-Expires"));
	if (accessKey !== keys.accessKey || region !== keys.region || !stamp.startsWith(day ?? "-")) return "bad_signature";
	const wanted = Buffer.from(signature(keys.secret, method, path, params, headers));
	const seen = Buffer.from(given);
	if (wanted.length !== seen.length || !timingSafeEqual(wanted, seen)) return "bad_signature";
	const signedAt = dateOf(stamp).getTime();
	if (!Number.isFinite(expires) || expires < 1 || expires > 604_800 || !Number.isFinite(signedAt))
		return "bad_signature";
	if (now.getTime() > signedAt + expires * 1000 || now.getTime() + 15 * 60_000 < signedAt) return "expired";
	return "ok";
}

export function resignLink(keys: BucketKeys, link: string, signedAt: Date): string {
	const url = new URL(link);
	const params = pairs(url.search.slice(1)).filter(([key]) => key !== "X-Amz-Signature");
	const stamp = amzDate(signedAt);
	const next = params.map(([key, value]): [string, string] => {
		if (key === "X-Amz-Date") return [key, stamp];
		if (key === "X-Amz-Credential") return [key, value.replace(/\/\d{8}\//, `/${stamp.slice(0, 8)}/`)];
		return [key, value];
	});
	const sig = signature(keys.secret, "GET", url.pathname, next, { host: url.host });
	const signed: [string, string][] = [...next, ["X-Amz-Signature", sig]];
	const query = signed.map(([key, value]) => `${strict(key)}=${strict(value)}`).join("&");
	return `${url.origin}${url.pathname}?${query}`;
}

const DENIED = (code: string, message: string) =>
	`<?xml version="1.0" encoding="UTF-8"?><Error><Code>${code}</Code><Message>${message}</Message></Error>`;

export function fakeBucket(origin: string, keys: BucketKeys): Server {
	const objects = new Map<string, { bytes: Buffer; type: string }>();
	const cors = {
		"access-control-allow-origin": origin,
		"access-control-allow-methods": "GET,PUT,HEAD,DELETE,OPTIONS",
		"access-control-allow-headers": "*",
		"access-control-expose-headers": "etag",
	};
	return createServer(async (request, response) => {
		for (const [key, value] of Object.entries(cors)) response.setHeader(key, value);
		const key = new URL(request.url ?? "/", "http://bucket").pathname;
		if (request.method === "OPTIONS") return response.end();
		if (!request.headers.authorization) {
			const check = checkLink(keys, request.method ?? "GET", request.url ?? "/", request.headers);
			if (check !== "ok") {
				response.statusCode = 403;
				response.setHeader("content-type", "application/xml");
				return response.end(
					check === "expired"
						? DENIED("AccessDenied", "Request has expired")
						: check === "unsigned"
							? DENIED("AccessDenied", "Access Denied")
							: DENIED("SignatureDoesNotMatch", "The request signature we calculated does not match"),
				);
			}
		}
		if (request.method === "PUT") {
			if (request.headers["if-none-match"] === "*" && objects.has(key)) {
				response.statusCode = 412;
				return response.end();
			}
			const chunks: Buffer[] = [];
			for await (const chunk of request) chunks.push(chunk as Buffer);
			objects.set(key, {
				bytes: Buffer.concat(chunks),
				type: request.headers["content-type"] ?? "binary/octet-stream",
			});
			response.setHeader("etag", '"app"');
			return response.end();
		}
		if (request.method === "DELETE") {
			objects.delete(key);
			response.statusCode = 204;
			return response.end();
		}
		const stored = objects.get(key);
		if ((request.method === "GET" || request.method === "HEAD") && stored) {
			response.setHeader("content-type", stored.type);
			for (const [name, value] of new URL(request.url ?? "/", "http://bucket").searchParams)
				if (name.startsWith("response-")) response.setHeader(name.slice("response-".length), value);
			response.setHeader("content-length", stored.bytes.length);
			return response.end(request.method === "GET" ? stored.bytes : undefined);
		}
		response.setHeader("content-type", "application/xml");
		if (request.url?.includes("acl"))
			return response.end(
				'<?xml version="1.0" encoding="UTF-8"?><AccessControlPolicy><Owner><ID>app</ID></Owner><AccessControlList>' +
					'<Grant><Grantee xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="CanonicalUser"><ID>app</ID>' +
					"</Grantee><Permission>FULL_CONTROL</Permission></Grant></AccessControlList></AccessControlPolicy>",
			);
		response.statusCode = 404;
		response.end('<?xml version="1.0" encoding="UTF-8"?><Error><Code>NoSuchKey</Code></Error>');
	});
}
