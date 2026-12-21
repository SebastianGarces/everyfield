import "../../../tests/support/check-local.mts";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import { fakeBucket, resignLink } from "../bucket.ts";

const fromDb = createRequire(new URL("../../../packages/db/package.json", import.meta.url));
const { GetObjectCommand, PutObjectCommand, S3Client } = fromDb("@aws-sdk/client-s3");
const { getSignedUrl } = fromDb("@aws-sdk/s3-request-presigner");

const keys = { accessKey: "app-test", secret: "bucket-secret", region: "auto" };
const server = fakeBucket("http://127.0.0.1", keys);
let client: InstanceType<typeof S3Client>;
let endpoint = "";
const BYTES = Buffer.from("%PDF-1.7 the stored bytes of a private file");

before(async () => {
	server.listen(0, "127.0.0.1");
	await once(server, "listening");
	endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
	client = new S3Client({
		endpoint,
		region: keys.region,
		forcePathStyle: true,
		credentials: { accessKeyId: keys.accessKey, secretAccessKey: keys.secret },
	});
	await client.send(
		new PutObjectCommand({ Bucket: "b", Key: "tenant/file", Body: BYTES, ContentType: "application/pdf" }),
	);
});
after(() => server.close());

const download = (signingDate = new Date(), credentials = keys) =>
	getSignedUrl(
		credentials === keys
			? client
			: new S3Client({
					endpoint,
					region: keys.region,
					forcePathStyle: true,
					credentials: { accessKeyId: credentials.accessKey, secretAccessKey: credentials.secret },
				}),
		new GetObjectCommand({ Bucket: "b", Key: "tenant/file", ResponseContentDisposition: "attachment" }),
		{ expiresIn: 300, signingDate },
	);

async function open(link: string) {
	const response = await fetch(link);
	return { status: response.status, body: Buffer.from(await response.arrayBuffer()) };
}

test("a fresh link the storage SDK signed returns the stored bytes, type and the link's disposition", async () => {
	const response = await fetch(await download());
	assert.equal(response.status, 200);
	assert.deepEqual(Buffer.from(await response.arrayBuffer()), BYTES);
	assert.equal(response.headers.get("content-type"), "application/pdf");
	assert.equal(response.headers.get("content-disposition"), "attachment");
});

test("the server's own read gets the type the upload stored", async () => {
	const read = await client.send(new GetObjectCommand({ Bucket: "b", Key: "tenant/file" }));
	assert.equal(read.ContentType, "application/pdf");
	assert.deepEqual(Buffer.from(await read.Body!.transformToByteArray()), BYTES);
});

test("a link signed more than 300 s ago returns no bytes of the file", async () => {
	const seen = await open(await download(new Date(Date.now() - 301_000)));
	assert.equal(seen.status, 403);
	assert.match(seen.body.toString(), /Request has expired/);
	assert.equal(seen.body.includes(BYTES.subarray(0, 8)), false);
});

test("a fresh link moved to an old signing time is refused as expired", async () => {
	const moved = resignLink(keys, await download(), new Date(Date.now() - 301_000));
	const seen = await open(moved);
	assert.equal(seen.status, 403);
	assert.match(seen.body.toString(), /Request has expired/);
	const inside = await open(resignLink(keys, await download(), new Date(Date.now() - 200_000)));
	assert.equal(inside.status, 200);
});

test("a tampered, unsigned or wrongly keyed link returns no bytes", async () => {
	const link = new URL(await download());
	const tampered = new URL(link);
	tampered.searchParams.set("X-Amz-Expires", "604800");
	const otherKey = new URL(link);
	otherKey.pathname = "/b/tenant/other";
	const unsigned = `${endpoint}/b/tenant/file`;
	const foreign = await download(new Date(), { ...keys, secret: "someone-else" });
	for (const target of [tampered.href, otherKey.href, unsigned, foreign]) {
		const seen = await open(target);
		assert.equal(seen.status, 403, target);
		assert.equal(seen.body.includes(BYTES.subarray(0, 8)), false, target);
	}
});

test("a presigned upload with its signed headers is stored, and a changed type is refused", async () => {
	const body = Buffer.from("uploaded");
	const url = await getSignedUrl(
		client,
		new PutObjectCommand({ Bucket: "b", Key: "tenant/upload", ContentType: "text/plain", ContentLength: body.length }),
		{ expiresIn: 300, signableHeaders: new Set(["content-type", "content-length"]) },
	);
	const changed = await fetch(url, { method: "PUT", body, headers: { "content-type": "text/html" } });
	assert.equal(changed.status, 403);
	const put = await fetch(url, { method: "PUT", body, headers: { "content-type": "text/plain" } });
	assert.equal(put.status, 200);
});
