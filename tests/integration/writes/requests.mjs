import assert from "node:assert/strict";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { existsSync, readFileSync, watch } from "node:fs";
import { EventEmitter } from "node:events";
import { dirname } from "node:path";
import { createServer as httpServer } from "node:http";
import { crc32, deflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { raced } from "../../support/fixture.mts";
import { testDatabase } from "../../support/test-database.mts";
import { sql } from "../../../packages/db/src/query.ts";
import { createIdentityService } from "../../../packages/domain/src/identity/index.ts";
import { createOnboardingProducer } from "../../../packages/domain/src/onboarding/index.ts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { BODY_JSON_MAX } from "../../../packages/contracts/src/documents/body.ts";
import { nativeFromText } from "../../../packages/contracts/src/documents/native.ts";
import { IMPORT_BYTES_MAX } from "../../../packages/contracts/src/documents/values.ts";
import { documentsWriter } from "../../../packages/domain/src/documents/index.ts";
import { peopleWriter } from "../../../packages/domain/src/people/index.ts";
import { teamsWriter } from "../../../packages/domain/src/teams/index.ts";
import { CATALOG } from "../../../packages/domain/src/tasks/catalog.ts";
import { p as wordParagraph, storedZip } from "../documents/fixtures/word.mts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { holdPort } from "./held-port.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = root + "apps/web/";
const output = process.env.EVF_WRITE_COUNTS;
assert.ok(output, "Set EVF_WRITE_COUNTS");
assert.ok(
	existsSync(web + ".next/BUILD_ID"),
	"No production build in apps/web/.next. Run `corepack pnpm build` first.",
);

const nextPort = await holdPort("127.0.0.1");
const { port } = nextPort;
const origin = `http://127.0.0.1:${port}`;
const readInput = (input) => encodeURIComponent(JSON.stringify(input));
const database = await testDatabase({ prefix: "wp011rq", roles: { runtime: ["runtime"], auth: ["auth"] }, max: 2 });
const { admin } = database,
	{ runtime, auth: authDb } = database.pools;
const login = (role) => database.logins[role].url.href;
let server, bucket;
try {
	const secret = randomBytes(32).toString("hex");

	let ip = 0;
	const identity = createIdentityService({
		signup: "open",
		db: runtime,
		authDb,
		admissionDb: runtime,
		scheduleDelivery: () => {},
		origin,
		secret,
		trustedIp: () => `127.0.9.${ip}`,
		enqueueMail: async () => {},
		diagnostic: () => {},
	});
	const call = (path, body, cookie) =>
		identity.handle(
			new Request(`${origin}/api/auth/${path}`, {
				method: body === undefined ? "GET" : "POST",
				headers: {
					host: new URL(origin).host,
					origin,
					"content-type": "application/json",
					...(cookie ? { cookie } : {}),
				},
				...(body === undefined ? {} : { body: JSON.stringify(body) }),
			}),
		);
	async function account(name) {
		ip++;
		const email = `${name.toLowerCase()}@requests.example.test`,
			secretWord = "Requests-pass-" + randomBytes(6).toString("hex");
		const registered = await call("register", {
			kind: "plant_precreation",
			name,
			email,
			password: secretWord,
			requestKey: randomUUID(),
		});
		assert.ok(registered.ok, `register ${name}: ${registered.status}`);
		await admin.execute(sql`UPDATE auth_user SET email_verified=true WHERE email=${email}`);
		await admin.execute(
			sql`UPDATE account SET registration_state='active' WHERE auth_user_id=(SELECT id FROM auth_user WHERE email=${email})`,
		);
		const signedIn = await call("sign-in/email", { email, password: secretWord });
		assert.ok(signedIn.ok, `sign in ${name}: ${signedIn.status}`);
		const cookie = signedIn.headers
			.getSetCookie()
			.map((v) => v.split(";")[0])
			.join("; ");
		const session = await (await call("get-session", undefined, cookie)).json();
		assert.equal(session.status, "active");
		return { cookie, email, password: secretWord, accountId: session.accountId, sessionId: session.sessionId };
	}
	const owner = await account("Owner"),
		member = await account("Member");
	const noop = async () => {};
	const created = await gatedTransaction(runtime, (tx) =>
		createOnboardingProducer({ invalidate: noop, notice: noop, enqueue: noop }).createPlant(
			tx,
			{ session: owner.sessionId, selected: { kind: "account", id: owner.accountId } },
			{
				requestKey: randomUUID(),
				expectedRevision: "1",
				input: { name: "Request Church", locality: { city: "Austin" }, timeZone: "America/Chicago", confirmed: true },
			},
		),
	);
	assert.equal(created.status, "ok");
	const plant = created.value.plant;
	await admin.execute(
		sql`INSERT INTO seat(account_id,plant_id,role,accepted_at) VALUES(${member.accountId},${plant.id},'member',clock_timestamp())`,
	);
	const ctx = { session: owner.sessionId, selected: plant };
	const resident = await account("Resident");
	const sendingChurch = async (name) => {
		const id = randomUUID(),
			person = randomUUID(),
			invitation = randomUUID();
		await admin.execute(
			sql`INSERT INTO organization(id,kind,name,timezone,material_revision) VALUES(${id},'sending_church',${name},'America/Chicago',1)`,
		);
		await admin.execute(
			sql`INSERT INTO affiliation(plant_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings) VALUES(${plant.id},${id},clock_timestamp(),true,true,false,false,true,false,false)`,
		);
		const [{ id: link }] = (
			await admin.execute(
				sql`INSERT INTO affiliation(account_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings) VALUES(${resident.accountId},${id},clock_timestamp(),false,false,false,false,false,false,false) RETURNING id`,
			)
		).rows;
		await admin.execute(
			sql`INSERT INTO person(id,tenant_id,organization_id,display_name,source,state,linked_account_id,created_at,revision) VALUES(${person},${id},${id},'Resident','other','live',${resident.accountId},clock_timestamp(),1)`,
		);
		await admin.execute(
			sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,accepted_account_id,resident_person_id) VALUES(${invitation},${id},'residency_link','resident@requests.example.test',${randomUUID()},'accepted',clock_timestamp(),${resident.accountId},${person})`,
		);
		await admin.execute(
			sql`INSERT INTO residency_link(id,organization_id,person_id,account_id,affiliation_id,invitation_id,accepted_at,consent_revision,revision,share_foundations,share_milestones) VALUES(${randomUUID()},${id},${person},${resident.accountId},${link},${invitation},clock_timestamp(),1,1,true,false)`,
		);
	};
	await sendingChurch("Harbor Sending Church");
	const churchDocument = async (templateId) => {
		const actor = await RequestActor.resolve(runtime, owner.sessionId);
		const r = await documentsWriter.createFromTemplate(runtime, actor, { templateId, requestKey: randomUUID() });
		assert.equal(r.status, "ok", JSON.stringify(r));
		return r.value.id;
	};
	const policyDocument = await churchDocument("conflict-of-interest-policy");
	const archivedDocument = await churchDocument("conflict-of-interest-policy");
	{
		const actor = await RequestActor.resolve(runtime, owner.sessionId);
		const r = await documentsWriter.archiveChurch(runtime, actor, {
			documentId: archivedDocument,
			expectedRevision: "1",
		});
		assert.equal(r.status, "ok", JSON.stringify(r));
	}
	const uploadedDocument = randomUUID();
	{
		const object = randomUUID();
		const key = `private/${plant.id}/${object}`;
		await admin.execute(sql`INSERT INTO file_object(id,tenant_id,purpose,opaque_key,media_type,byte_count,max_bytes,sha256,state,upload_key,claim_generation)
			VALUES(${object},${plant.id},'native_import',${key},'application/pdf',9,9,${"a".repeat(64)},'ready',${object},0)`);
		await admin.execute(
			sql`INSERT INTO document(id,tenant_id,kind,title) VALUES(${uploadedDocument},${plant.id},'church_file','Lease')`,
		);
		await admin.execute(sql`INSERT INTO document_revision(tenant_id,document_id,version_number,body,content_hash,import_object_id,import_state,recorded_at)
			VALUES(${plant.id},${uploadedDocument},1,'',${"a".repeat(64)},${object},'ready',clock_timestamp())`);
	}
	const saveWritten = async (body, documentId, expectedRevision = "0") => {
		const actor = await RequestActor.resolve(runtime, owner.sessionId);
		const r = await documentsWriter.saveNative(runtime, actor, {
			title: "Welcome",
			body,
			documentId,
			expectedRevision,
		});
		assert.equal(r.status, "ok", JSON.stringify(r));
		return r.value;
	};
	const writtenDocument = await saveWritten(nativeFromText("Welcome to the church plant."));
	const person = async (displayName) => {
		const r = await gatedTransaction(runtime, (tx) =>
			peopleWriter.createPerson(tx, ctx, { requestKey: randomUUID(), input: { displayName, stage: "prospect" } }),
		);
		assert.equal(r.status, "ok");
		return r.value.person;
	};
	const note = async (p, body) => {
		const r = await gatedTransaction(runtime, (tx) =>
			peopleWriter.addNote(tx, ctx, {
				requestKey: randomUUID(),
				expectedRevision: p.revision,
				input: { personId: p.id, body },
			}),
		);
		assert.equal(r.status, "ok");
		const [row] = (await admin.execute(sql`SELECT revision::text AS revision FROM person WHERE id=${p.id}`)).rows;
		return { ...p, revision: row.revision };
	};
	const task = (title) =>
		admin.execute(
			sql`INSERT INTO task(plant_id,title,category,priority,status,created_at,due_kind) VALUES(${plant.id},${title},'general','medium','not_started',clock_timestamp(),'undated')`,
		);
	let maria = await person("Maria Santos");
	maria = await note(maria, "First note");
	await task("First task");
	const [{ id: followUpId }] = (
		await admin.execute(
			sql`INSERT INTO task(plant_id,title,category,priority,status,created_at,due_kind,person_id,creator_id) VALUES(${plant.id},'Follow up with Maria Santos','follow_up','medium','not_started',clock_timestamp(),'undated',${maria.id},${owner.accountId}) RETURNING id`,
		)
	).rows;
	const notices = (count) =>
		admin.execute(sql`INSERT INTO notice(tenant_id,recipient_id,category,purpose,logical_key,source_record_id,source_revision,title,eligible_at,created_at,timezone)
			SELECT ${plant.id},${owner.accountId},'task','task_due',${plant.id}::text || '/task_due/' || t.id || '/' || g,t.id,g,'Task due ' || g,
				clock_timestamp() - g * interval '1 minute',clock_timestamp(),'America/Chicago'
			FROM (SELECT id FROM task WHERE plant_id=${plant.id} ORDER BY created_at LIMIT 1) t, generate_series(1, ${count}) g
			ON CONFLICT DO NOTHING`);
	await notices(3);
	const teams = async (op, input) => {
		const r = await gatedTransaction(runtime, (tx) => op(tx, ctx, { requestKey: randomUUID(), ...input }));
		assert.equal(r.status, "ok", JSON.stringify(r));
		return r.value;
	};
	const ministry = (await teams(teamsWriter.create, { input: { name: "Worship" } })).team;
	const staff = async (name) => {
		const { role } = await teams(teamsWriter.createRole, { input: { teamId: ministry.id, name } });
		const holder = await person(`${name} holder`);
		await teams(teamsWriter.assignRole, {
			expectedRevision: role.revision,
			input: { roleId: role.id, teamId: ministry.id, personId: holder.id },
		});
	};
	await staff("Worship lead");
	const sections = (n) =>
		JSON.stringify(
			Array.from({ length: n }, (_, i) => ({ id: `s${i}`, title: `Section ${i + 1}`, minutes: 5 + (i % 4) })),
		);
	const meeting = async (type, { agenda = 0, venue = true, team = null } = {}) => {
		const id = randomUUID();
		await admin.execute(
			sql`INSERT INTO meeting(id,plant_id,type,title,local_date,local_time,timezone,starts_at,resolver_version,status,attendance_revision,agenda,venue_name,venue_address,team_id)
				VALUES(${id},${plant.id},${type},NULL,'2026-11-10','18:30','America/Chicago','2026-11-11T00:30:00Z','test','planning',1,${sections(agenda)}::jsonb,
					${venue ? "Harbor Hall" : null},${venue ? "12 Dock Street" : null},${team})`,
		);
		return id;
	};
	const guest = (meetingId, personId) =>
		admin.execute(
			sql`INSERT INTO participation(plant_id,meeting_id,person_id,roster_member,rsvp,presence) VALUES(${plant.id},${meetingId},${personId},false,'confirmed','absent')`,
		);
	const leadership = randomUUID();
	await admin.execute(
		sql`INSERT INTO team(id,plant_id,name,state,sort_order,template_key) VALUES(${leadership},${plant.id},'Leadership','active',99,'leadership')`,
	);
	const eldersRole = randomUUID();
	await admin.execute(
		sql`INSERT INTO team_role(id,plant_id,team_id,name,leadership,sort_order) VALUES(${eldersRole},${plant.id},${leadership},'Elder',true,1)`,
	);
	await admin.execute(
		sql`INSERT INTO team_tenure(plant_id,role_id,person_id,started_on) VALUES(${plant.id},${eldersRole},${maria.id},'2026-01-01')`,
	);
	const visionMeeting = await meeting("vision_meeting", { agenda: 6 });
	const emptyMeeting = await meeting("vision_meeting", { venue: false });
	const boardMeeting = await meeting("team_meeting", { agenda: 3, team: leadership });
	for (const m of [visionMeeting, boardMeeting]) await guest(m, maria.id);
	for (const name of ["Ada", "Ben"]) await guest(visionMeeting, (await person(`${name} Guest`)).id);

	const GLOBAL = "00000000-0000-0000-0000-000000000000";
	const hash = () => randomBytes(32).toString("hex");
	const wikiSection = randomUUID(),
		release = randomUUID();
	await admin.execute(
		sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES(${wikiSection},'section','framework/start',${GLOBAL})`,
	);
	await admin.execute(sql`INSERT INTO reference_release(id,release_key,artifact_locator,manifest_hash,state,complete_at,validated_at,approval_locator,approval_hash,chunker_version,embedding_profile,embedding_dimensions,tenant_id,expected_passages)
		VALUES(${release},${"release-" + release},'memory://census',${hash()},'validated',clock_timestamp(),clock_timestamp(),'memory://approval',${hash()},'v','profile',1,${GLOBAL},0)`);
	const wikiArticle = async (slug, position) => {
		const article = randomUUID();
		await admin.execute(
			sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES(${article},'article',${slug},${GLOBAL})`,
		);
		await admin.execute(sql`INSERT INTO article_revision(id,article_id,tenant_id,release_id,revision_number,title,slug,excerpt,body,content_type,phase,position,content_hash,published_at,meaningful,meaningful_sequence,section_id,related_slugs)
			VALUES(${randomUUID()},${article},${GLOBAL},${release},1,${"Article " + slug},${slug},${"About " + slug},${"Opening line.\n## Part\n> A quote\n\n1. First\n2. Second"},'safe_mdx',1,${position},${hash()},clock_timestamp(),true,1,${wikiSection},ARRAY[]::text[])`);
		await admin.execute(sql`INSERT INTO reference_version(id,item_id,release_id,version_number,artifact_path,content_hash,source_credit)
			VALUES(${randomUUID()},${article},${release},1,${"wiki/" + slug},${hash()},'Census credit')`);
	};
	await wikiArticle("census-lead", 1);
	await admin.execute(
		sql`INSERT INTO wiki_default_source(account_id,plant_id,organization_id,updated_at) VALUES(${member.accountId},${plant.id},NULL,clock_timestamp())`,
	);
	await admin.execute(sql`INSERT INTO reference_activation(id,release_id,activation_number,activated_at,actor_tombstone,reason,expected_prior_number)
		VALUES(${randomUUID()},${release},1,clock_timestamp(),'census','census',0)`);

	const bucketCalls = [];
	const changes = new EventEmitter();
	const objects = new Map();
	bucket = httpServer(async (request, response) => {
		bucketCalls.push(`${request.method} ${request.url}`);
		changes.emit("change");
		const key = new URL(request.url, "http://bucket").pathname;
		if (request.method === "PUT") {
			const chunks = [];
			for await (const chunk of request) chunks.push(chunk);
			objects.set(key, Buffer.concat(chunks));
			response.setHeader("etag", '"census"');
			return response.end();
		}
		if (request.method === "GET" && objects.has(key)) {
			response.setHeader("content-length", objects.get(key).length);
			return response.end(objects.get(key));
		}
		response.setHeader("content-type", "application/xml");
		response.end(
			'<?xml version="1.0" encoding="UTF-8"?><AccessControlPolicy><Owner><ID>census</ID></Owner><AccessControlList>' +
				'<Grant><Grantee xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="CanonicalUser"><ID>census</ID>' +
				"</Grantee><Permission>FULL_CONTROL</Permission></Grant></AccessControlList></AccessControlPolicy>",
		);
	});
	await new Promise((resolve) => bucket.listen(0, "127.0.0.1", resolve));

	server = nextPort.spawn(
		process.execPath,
		[web + "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)],
		{
			cwd: web,
			env: {
				PATH: process.env.PATH,
				HOME: process.env.HOME,
				NODE_ENV: "production",
				NEXT_TELEMETRY_DISABLED: "1",
				NODE_OPTIONS: "--require=" + fileURLToPath(new URL("./observer.cjs", import.meta.url)),
				EVF_WRITE_COUNTS: output,
				IDENTITY_DATABASE_URL: login("runtime"),
				IDENTITY_AUTH_DATABASE_URL: login("auth"),
				IDENTITY_ORIGIN: origin,
				IDENTITY_SECRET: secret,
				IDENTITY_MAIL_KEY: randomBytes(32).toString("hex"),
				IDENTITY_ADDRESS_KEY: randomBytes(32).toString("hex"),
				IDENTITY_MAIL_FROM: "requests@example.test",
				AWS_BUCKET_NAME: "census-private",
				AWS_ACCESS_KEY_ID: "census",
				AWS_SECRET_ACCESS_KEY: randomBytes(16).toString("hex"),
				AWS_ENDPOINT_URL_S3: `http://127.0.0.1:${bucket.address().port}`,
			},
			stdio: ["ignore", "pipe", "pipe"],
		},
	);
	let log = "";
	for (const stream of [server.stdout, server.stderr])
		stream.on("data", (chunk) => {
			log += chunk;
			changes.emit("change");
		});
	const exited = new Promise((resolve) => server.once("exit", resolve));
	const watcher = watch(dirname(output), () => changes.emit("change"));
	watcher.unref();
	const until = (check, message) =>
		new Promise((resolve, reject) => {
			const finish = (settle, value) => {
				changes.off("change", probe);
				server.off("exit", gone);
				settle(value);
			};
			const gone = () => finish(reject, Error(message + "\n" + log.slice(-2000)));
			const probe = () => {
				try {
					const value = check();
					if (value !== undefined && value !== false) finish(resolve, value);
				} catch (error) {
					finish(reject, error);
				}
			};
			changes.on("change", probe);
			server.once("exit", gone);
			probe();
		});
	await until(() => /Ready in/.test(log), "next start never became ready");
	assert.equal((await fetch(origin + "/signin")).ok, true, "next start did not answer:\n" + log.slice(-2000));

	const manifest = JSON.parse(readFileSync(web + ".next/server/server-reference-manifest.json", "utf8"));
	const actionId = (file, name) => {
		const found = Object.entries(manifest.node).filter(
			([, a]) => a.exportedName === name && a.filename?.replace(/\\/g, "/").endsWith(file),
		);
		assert.equal(found.length, 1, `one server action ${file}#${name} in the build`);
		return found[0][0];
	};
	const get = async (name, path, cookie, status = 200, headers = {}) => {
		const r = await fetch(origin + path, {
			headers: { ...headers, ...(name ? { "x-evf-request": name } : {}), cookie },
			redirect: "manual",
		});
		const body = await r.text();
		assert.equal(r.status, status, `${name}: HTTP ${r.status}`);
		return body;
	};
	const read = async (name, path, what, input, cookie = owner.cookie) =>
		JSON.parse(await get(name, `${path}?what=${what}&in=${readInput(input)}`, cookie));
	const actReply = async (name, page, file, action, args, cookie = owner.cookie) => {
		const r = await fetch(origin + page, {
			method: "POST",
			headers: {
				...(name ? { "x-evf-request": name } : {}),
				cookie,
				origin,
				accept: "text/x-component",
				"next-action": actionId(file, action),
				"content-type": "text/plain;charset=UTF-8",
			},
			body: JSON.stringify(args),
		});
		const text = await r.text();
		assert.equal(r.status, 200, `${name}: HTTP ${r.status}`);
		const line = text.split("\n").find((l) => l.startsWith("1:"));
		assert.ok(line, `${name}: no action result`);
		return { result: JSON.parse(line.slice(2)), setCookies: r.headers.getSetCookie() };
	};
	const act = async (...request) => (await actReply(...request)).result;

	const census = (
		await admin.execute(
			sql`INSERT INTO conversation(tenant_id,account_id,context_kind,title) VALUES(${plant.id},${owner.accountId},'plant','Census') RETURNING id`,
		)
	).rows[0].id;
	const reviewCard = async (city) => {
		const review = {
			target: { kind: "person", id: maria.id, label: "Maria Santos" },
			changes: [{ field: "city", before: null, after: city }],
		};
		const proposal = (
			await admin.execute(sql`INSERT INTO proposal(tenant_id,account_id,conversation_id,operation,input,review,digest,state,expires_at)
				VALUES(${plant.id},${owner.accountId},${census},'people.updatePerson',${JSON.stringify({ personId: maria.id, patch: { city } })}::jsonb,
					${JSON.stringify(review)}::jsonb,${"0".repeat(64)},'pending',clock_timestamp()+interval '1 day') RETURNING id`)
		).rows[0].id;
		const result = { operation: "evry.prepareProposal", status: "available", rows: [], total: 0, page: 1, next: null };
		await admin.execute(sql`WITH c AS (
				UPDATE conversation SET last_sequence=last_sequence+1,updated_at=clock_timestamp() WHERE id=${census} RETURNING id,last_sequence
			) INSERT INTO conversation_event(conversation_id,sequence,kind,body)
			SELECT id,last_sequence,'tool_result',${JSON.stringify({ operation: "evry.prepareProposal", result: { ...result, completeness: "complete", exclusions: [], proposalId: proposal } })}::jsonb FROM c`);
	};
	const openReviews = async () => {
		const read = await fetch(origin + "/api/evry/open", { headers: { cookie: owner.cookie } }).then((r) => r.json());
		return Object.values(read.reviews).filter((r) => r?.status === "pending").length;
	};
	for (let i = 0; i < 2; i++) await reviewCard(`Census ${i}`);

	await admin.execute(sql`UPDATE plant SET onboarding_completed_at=clock_timestamp() WHERE id=${plant.id}`);
	const pages = [
		["GET /overview", "/overview", owner.cookie],
		["GET /overview (member)", "/overview", member.cookie],
		["GET /people", "/people", owner.cookie],
		["GET /people?view=pipeline", "/people?view=pipeline", owner.cookie],
		["GET /people (member)", "/people", member.cookie],
		["GET /people/[personId]", `/people/${maria.id}`, owner.cookie],
		["GET /tasks", "/tasks", owner.cookie],
		["GET /tasks?task=<follow-up>", `/tasks?task=${followUpId}`, owner.cookie],
		["GET /tasks/follow-ups", "/tasks/follow-ups", owner.cookie],
		["GET /tasks/read?what=rows", `/tasks/read?what=rows&in=${readInput({ taskIds: [followUpId] })}`, owner.cookie],
		["GET /wiki", "/wiki", owner.cookie],
		["GET /wiki/[slug]", "/wiki/census-lead", owner.cookie],
		["GET /wiki/[slug] (default source)", "/wiki/census-lead", member.cookie],
		["GET /wiki/[slug] (crawler)", "/wiki/census-lead", "", 200, { "user-agent": "Googlebot/2.1" }],
		["GET /api/evry/open", "/api/evry/open", owner.cookie],
		["GET /api/evry/conversations/[id]", `/api/evry/conversations/${census}`, owner.cookie],
		["GET /documents", "/documents", owner.cookie],
		["GET /documents/church", "/documents/church", owner.cookie],
		["GET /documents/church (member)", "/documents/church", member.cookie],
		["GET /documents/church/archived", "/documents/church/archived", owner.cookie],
		["GET /documents/church/[documentId]", `/documents/church/${policyDocument}`, owner.cookie],
		["GET /documents/church/[documentId] (archived)", `/documents/church/${archivedDocument}`, owner.cookie],
		["GET /documents/church/[documentId] (archived, member)", `/documents/church/${archivedDocument}`, member.cookie],
		["GET /documents/church/[documentId] (uploaded, member)", `/documents/church/${uploadedDocument}`, member.cookie],
		["GET /documents/church/[documentId]/file", `/documents/church/${policyDocument}/file?format=pdf`, member.cookie],
		["GET /documents/written/[documentId]", `/documents/written/${writtenDocument.id}`, owner.cookie],
		["GET /documents/written/[documentId] (member)", `/documents/written/${writtenDocument.id}`, member.cookie],
		["GET /home", "/home", owner.cookie, 307],
		["GET /meetings", "/meetings", owner.cookie],
		["GET /meetings/[meetingId]", `/meetings/${visionMeeting}`, owner.cookie],
		["GET /meetings/[meetingId] (leadership team meeting)", `/meetings/${boardMeeting}`, owner.cookie],
		["GET /meetings/[meetingId]/agenda", `/meetings/${visionMeeting}/agenda`, owner.cookie],
		[
			"GET /meetings/[meetingId]/agenda:no sections and nobody listed",
			`/meetings/${emptyMeeting}/agenda`,
			owner.cookie,
		],
		["GET /meetings/[meetingId]/agenda:leadership team meeting", `/meetings/${boardMeeting}/agenda`, owner.cookie],
		["GET /meetings/[meetingId]/sign-in", `/meetings/${visionMeeting}/sign-in`, owner.cookie],
		["GET /settings", "/settings", owner.cookie],
		["GET /settings/brand", "/settings/brand", owner.cookie],
		["GET /settings/sharing", "/settings/sharing", resident.cookie],
		["GET /settings/sharing (plant)", "/settings/sharing", owner.cookie],
		["GET /notifications", "/notifications", owner.cookie],
		["GET /notifications/read?what=count", `/notifications/read?what=count&in=${readInput({})}`, owner.cookie],
		["GET /ministries", "/ministries", owner.cookie],
		["GET /ministries?view=chart", "/ministries?view=chart", owner.cookie],
		["GET /ministries/[teamId]", `/ministries/${ministry.id}`, owner.cookie],
		["GET /intelligence", "/intelligence", owner.cookie],
		["GET /intelligence/trends", "/intelligence/trends", owner.cookie],
		["GET /intelligence/journey", "/intelligence/journey", owner.cookie],
		["GET /intelligence/attestations", "/intelligence/attestations", owner.cookie],
		["GET /intelligence/attestations (member)", "/intelligence/attestations", member.cookie],
		["GET /me/check-in", "/me/check-in", owner.cookie],
		["GET /me/check-in (member)", "/me/check-in", member.cookie],
		["GET /signin (signed out)", "/signin", ""],
	];
	await until(
		() => bucketCalls.length > 0 && log.includes('"event":"warm_rest"'),
		"server start never checked the bucket or never opened every connection",
	);
	assert.deepEqual(bucketCalls, ["GET /census-private/?acl="]);
	const sample = (name) =>
		until(
			() =>
				readFileSync(output, "utf8")
					.split("\n")
					.filter(Boolean)
					.flatMap((line) => {
						try {
							return [JSON.parse(line)];
						} catch {
							return [];
						}
					})
					.find((r) => r.name === name),
			`${name}: no sample`,
		);
	await get("GET /people/[personId]", `/people/${maria.id}`, owner.cookie);
	assert.equal(
		(await sample("GET /people/[personId]")).connects,
		0,
		"the first person page opened a database connection",
	);
	const sign = "POST people.assessments.signCommitmentUpload";
	const signed = await act(
		sign,
		`/people/${maria.id}`,
		"apps/web/src/features/people/assessments/actions.ts",
		"signCommitmentUpload",
		[{ personId: maria.id, mime: "image/png", byteLength: 68 }],
	);
	assert.equal(signed.status, "ok", JSON.stringify(signed));
	assert.equal((await sample(sign)).connects, 0, "the first upload sign opened a database connection");
	assert.deepEqual(bucketCalls, ["GET /census-private/?acl="], "the first upload sign called the bucket");

	for (const [, path, cookie, , headers] of pages)
		await fetch(origin + path, { headers: { ...headers, cookie } }).then((r) => r.text());
	for (const [name, path, cookie, status, headers] of pages) await get(name, path, cookie, status, headers);
	const sharingPage = await fetch(origin + "/settings/sharing", { headers: { cookie: resident.cookie } }).then((r) =>
		r.text(),
	);
	assert.match(sharingPage, /Residency with <!-- -->Harbor Sending Church|Residency with Harbor Sending Church/);

	const people = "apps/web/src/features/people/actions.ts";
	const key = randomUUID();
	const made = await act("POST people.createPerson", "/people", people, "createPerson", [
		key,
		{ displayName: "New person" },
	]);
	assert.equal(made.status, "ok");
	const replay = await act("POST people.createPerson (replay)", "/people", people, "createPerson", [
		key,
		{ displayName: "New person" },
	]);
	assert.deepEqual(replay, made);
	const personId = made.value.personId;
	const renamed = await act("POST people.updatePerson", "/people", people, "updatePerson", [
		randomUUID(),
		"1",
		personId,
		{ displayName: "Renamed person" },
	]);
	assert.equal(renamed.status, "ok");
	const stale = await act("POST people.updatePerson (stale revision)", "/people", people, "updatePerson", [
		randomUUID(),
		"1",
		personId,
		{ displayName: "Stale rename" },
	]);
	assert.equal(stale.status, "refused");
	assert.equal((await sample("POST people.updatePerson (stale revision)")).rollbacks, 1);
	const addNote = (name, revision) =>
		act(name, "/people", people, "addNote", [randomUUID(), revision, { personId, body: "A note" }]);
	const noted = await addNote("POST people.addNote", renamed.value.person.revision);
	assert.equal(noted.status, "ok");
	const busy = "POST people.addNote:busy";
	const [retried] = await raced(admin, runtime, sql`SELECT id FROM plant WHERE id=${plant.id}::uuid FOR UPDATE`, [
		() => addNote(busy, noted.value.personRevision),
	]);
	assert.equal(retried.status, "ok");
	assert.equal((await sample(busy)).rollbacks, 1);
	const fields = "apps/web/src/features/people/fields/actions.ts";
	const page = `/people/${personId}`;
	const skillKey = randomUUID();
	const skill = { personId, name: "Piano", category: "worship", proficiency: null, notes: null };
	const skilled = await act("POST people.fields.addSkill", page, fields, "addSkill", [skillKey, skill]);
	assert.equal(skilled.status, "ok", JSON.stringify(skilled));
	const skillReplay = await act("POST people.fields.addSkill (replay)", page, fields, "addSkill", [skillKey, skill]);
	assert.deepEqual(skillReplay.value.skills, skilled.value.skills);
	const memberSkill = await act(
		"POST people.fields.addSkill (member)",
		page,
		fields,
		"addSkill",
		[randomUUID(), { ...skill, name: "Organ" }],
		member.cookie,
	);
	assert.equal(memberSkill.status, "refused", JSON.stringify(memberSkill));
	const duties = async (input) =>
		(
			await fetch(`${origin}/follow-ups/read?what=duties&in=${readInput(input)}`, {
				headers: { cookie: member.cookie },
			})
		).json();
	assert.deepEqual(await duties({ page: 1 }), { status: "refused", code: "invalid_input", route: true });
	const personDuties = await duties({ personId, page: 1 });
	assert.equal(personDuties.status, "ok", JSON.stringify(personDuties));
	const tagKey = randomUUID();
	const tagged = await act("POST people.fields.addPersonTag", page, fields, "addPersonTag", [
		tagKey,
		{ personId, name: "Hosts" },
	]);
	assert.equal(tagged.status, "ok", JSON.stringify(tagged));
	const tagReplay = await act("POST people.fields.addPersonTag (replay)", page, fields, "addPersonTag", [
		tagKey,
		{ personId, name: "Hosts" },
	]);
	assert.deepEqual(tagReplay.value.tags, tagged.value.tags);
	const skills = await read("GET /people/read?what=skills", "/people/read", "skills", { personId });
	assert.equal(skills.value.length, 1);
	const photo = await read("GET /people/read?what=photo", "/people/read", "photo", { personId });
	assert.deepEqual(photo.value, { status: "absent" });
	const tasked = await act("POST tasks.createTask", "/tasks", "apps/web/src/features/tasks/actions.ts", "createTask", [
		randomUUID(),
		{ title: "A task" },
	]);
	assert.equal(tasked.status, "ok");
	const followups = "apps/web/src/features/followups/actions.ts";
	const [{ revision: followUpRevision }] = (
		await admin.execute(sql`SELECT revision::text AS revision FROM task WHERE id=${followUpId}`)
	).rows;
	const tried = await act("POST followups.recordOutcome", `/follow-ups/${followUpId}`, followups, "recordOutcome", [
		randomUUID(),
		{
			target: { kind: "task", taskId: followUpId, expectedRevision: followUpRevision },
			outcome: "attempted_no_contact",
			channel: "phone",
			notes: null,
			completeTask: false,
		},
	]);
	assert.equal(tried.status, "ok", JSON.stringify(tried));
	const outcomeCorrected = await act(
		"POST followups.correctOutcome",
		`/people/${maria.id}`,
		followups,
		"correctOutcome",
		[
			randomUUID(),
			tried.value.record.revision,
			{
				outcomeId: tried.value.record.id,
				correction: { kind: "replace", outcome: "contacted", occurredAt: tried.value.record.occurredAt },
				reason: "She answered on the second ring",
			},
		],
	);
	assert.equal(outcomeCorrected.status, "ok", JSON.stringify(outcomeCorrected));
	const followUp = async (due = sql`'undated',NULL`) => {
		const [{ id, revision }] = (
			await admin.execute(
				sql`INSERT INTO task(plant_id,title,category,priority,status,created_at,due_kind,due_date,person_id,creator_id) VALUES(${plant.id},'Call Maria Santos','follow_up','medium','not_started',clock_timestamp(),${due},${maria.id},${owner.accountId}) RETURNING id, revision::text AS revision`,
			)
		).rows;
		return { kind: "task", taskId: id, expectedRevision: revision };
	};
	const outcome = async (name, target, input) => {
		const r = await act(`POST followups.recordOutcome (${name})`, `/people/${maria.id}`, followups, "recordOutcome", [
			randomUUID(),
			{ target, channel: "phone", notes: null, completeTask: false, ...input },
		]);
		assert.equal(r.status, "ok", JSON.stringify(r));
		return r.value;
	};
	await outcome(
		"person",
		{ kind: "person", personId: maria.id },
		{
			outcome: "contacted",
			occurredAt: tried.value.record.occurredAt,
		},
	);
	const dropped = await outcome("no longer needed", await followUp(), { outcome: "no_longer_needed" });
	assert.equal(dropped.task.status, "no_longer_needed");
	const other = await followUp();
	const [{ revision: triedRevision }] = (
		await admin.execute(sql`SELECT revision::text AS revision FROM task WHERE id=${followUpId}`)
	).rows;
	const finished = await outcome(
		"contacted, complete task",
		{ kind: "task", taskId: followUpId, expectedRevision: triedRevision },
		{ outcome: "contacted", occurredAt: tried.value.record.occurredAt, completeTask: true },
	);
	assert.deepEqual(
		finished.record.alsoFinished.map((x) => x.taskId),
		[other.taskId],
	);
	const dated = await followUp(sql`'date_only','2099-01-15'`);
	await admin.execute(
		sql`INSERT INTO task_assignee(plant_id,task_id,account_id) VALUES(${plant.id},${dated.taskId},${owner.accountId})`,
	);
	const completed = await outcome("complete dated assigned task", dated, {
		outcome: "attempted_no_contact",
		completeTask: true,
	});
	assert.equal(completed.task.status, "complete");
	const emailed = await act("POST people.createPerson (with email)", "/people", people, "createPerson", [
		randomUUID(),
		{ displayName: "Reachable guest", email: "guest@example.com" },
	]);
	assert.equal(emailed.status, "ok", JSON.stringify(emailed));
	const notifications = "apps/web/src/features/notifications/actions.ts";
	const owned = (
		await admin.execute(sql`SELECT id FROM notice WHERE recipient_id=${owner.accountId} ORDER BY eligible_at DESC`)
	).rows.map((r) => r.id);
	const [{ revision }] = (
		await admin.execute(sql`SELECT revision::text AS revision FROM account WHERE id=${owner.accountId}`)
	).rows;
	const envelope = () => ({ requestKey: randomUUID(), expectedRevision: revision });
	const marking = (name, action, input) =>
		act(name, "/notifications", notifications, action, [{ ...envelope(), input }]);
	const marked = await marking("POST notifications.markRead", "markRead", { noticeId: owned[0] });
	assert.deepEqual(marked, { status: "ok", value: { markedIds: [owned[0]] } });
	const selected = await marking("POST notifications.markSelectedRead", "markSelectedRead", { noticeIds: [owned[1]] });
	assert.deepEqual(selected, { status: "ok", value: { markedIds: [owned[1]] } });
	const all = await marking("POST notifications.markAllVisibleRead", "markAllVisibleRead", {
		cutoff: new Date().toISOString(),
	});
	assert.deepEqual(all, { status: "ok", value: { markedIds: [owned[2]] } });
	const settings = "apps/web/src/features/settings/actions.ts";
	const { value: section } = await read(null, "/settings/read", "section", { section: "account" });
	assert.equal(section.status, "ok", JSON.stringify(section));
	const saved = await act("POST settings.saveSection (account)", "/settings", settings, "saveSection", [
		{
			requestKey: randomUUID(),
			expectedRevision: section.value.revision,
			input: { section: "account", name: "Renamed owner" },
		},
	]);
	assert.equal(saved.status, "ok", JSON.stringify(saved));
	const keptProof = await actReply(
		null,
		"/confirm-email",
		settings,
		"confirmEmailChange",
		[],
		`${owner.cookie}; ef-email-change-proof=${randomBytes(24).toString("base64url")}`,
	);
	assert.equal(keptProof.result.status, "refused", JSON.stringify(keptProof.result));
	assert.ok(
		keptProof.setCookies.some((c) => /^ef-email-change-proof=;/.test(c) && /Path=\/confirm-email/i.test(c)),
		`confirmEmailChange answer ends the kept proof: ${JSON.stringify(keptProof.setCookies.map((c) => c.split("=")[0]))}`,
	);
	const brand = await act(
		"POST settings.brand.saveSettings",
		"/settings/brand",
		"apps/web/src/features/settings/brand/actions.ts",
		"saveBrand",
		[{ expectedRevision: "0", patch: { primaryColor: "#1F4E79" } }],
	);
	assert.equal(brand.status, "ok", JSON.stringify(brand));
	assert.equal(brand.value.revision, "1");

	const brandActions = "apps/web/src/features/settings/brand/actions.ts";
	const chunk = (type, data) => {
		const body = Buffer.concat([Buffer.from(type), data]);
		const out = Buffer.alloc(body.length + 8);
		out.writeUInt32BE(data.length, 0);
		body.copy(out, 4);
		out.writeUInt32BE(crc32(body), body.length + 4);
		return out;
	};
	const header = Buffer.alloc(13);
	header.writeUInt32BE(60, 0);
	header.writeUInt32BE(40, 4);
	header.set([8, 6, 0, 0, 0], 8);
	const pixels = Buffer.alloc(40 * (1 + 60 * 4));
	for (let y = 10; y < 30; y++)
		for (let x = 15; x < 45; x++) pixels.set([0x2e, 0x7d, 0x32, 0xff], y * (1 + 60 * 4) + 1 + x * 4);
	const logo = Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk("IHDR", header),
		chunk("IDAT", deflateSync(pixels)),
		chunk("IEND", Buffer.alloc(0)),
	]);
	const asset = (name, method, id, cookie, body, extra = {}) =>
		fetch(`${origin}/api/brand/assets/${id}`, {
			method,
			headers: {
				...(name ? { "x-evf-request": name } : {}),
				cookie,
				origin,
				...(body ? { "content-type": "image/png" } : {}),
				...extra,
			},
			body,
		});
	const ticket = await act("POST settings.brand.requestUpload", "/settings/brand", brandActions, "requestAssetUpload", [
		{ slot: "full_logo", mediaType: "image/png", byteLength: logo.length, altText: "Harvest Point logo" },
	]);
	assert.equal(ticket.status, "ok", JSON.stringify(ticket));
	const stored = await asset("PUT /api/brand/assets/[id]", "PUT", ticket.value.uploadId, owner.cookie, logo);
	assert.equal(stored.status, 204, await stored.text());
	const finalized = await act(
		"POST settings.brand.finalizeUpload",
		"/settings/brand",
		brandActions,
		"finalizeAssetUpload",
		[{ uploadId: ticket.value.uploadId, slot: "full_logo", altText: "Harvest Point logo", expectedRevision: "1" }],
	);
	assert.equal(finalized.status, "ok", JSON.stringify(finalized));
	assert.equal(finalized.value.revision, "2");
	const fileId = finalized.value.assets.full_logo.fileId;
	const served = await asset("GET /api/brand/assets/[id]", "GET", fileId, owner.cookie);
	assert.equal(served.status, 200);
	assert.equal(served.headers.get("cache-control"), "private, no-cache");
	assert.equal(served.headers.get("x-content-type-options"), "nosniff");
	assert.equal((await served.arrayBuffer()).byteLength > 0, true);
	const [{ sha256 }] = (await admin.execute(sql`SELECT sha256 FROM file_object WHERE id=${fileId}::uuid`)).rows;
	const etag = `"${sha256.slice(0, 32)}"`;
	assert.equal(served.headers.get("etag"), etag);
	assert.equal(served.headers.get("content-type"), "image/png");
	const objectReads = () => bucketCalls.filter((call) => call.startsWith("GET ") && !call.endsWith("?acl=")).length;
	const held = { "if-none-match": etag };
	const readsBefore = objectReads();
	const fresh = await asset(null, "GET", fileId, owner.cookie, undefined, held);
	assert.equal(fresh.status, 304);
	assert.equal(fresh.headers.get("etag"), etag);
	assert.equal(fresh.headers.get("content-type"), "image/png");
	assert.equal((await fresh.arrayBuffer()).byteLength, 0);
	assert.equal(objectReads(), readsBefore, "a matching If-None-Match read the object");
	const missed = await asset(null, "GET", fileId, owner.cookie, undefined, { "if-none-match": '"0"' });
	assert.equal(missed.status, 200);
	assert.equal((await missed.arrayBuffer()).byteLength > 0, true);
	assert.equal(objectReads(), readsBefore + 1);
	const { value: suggested } = await read("GET /settings/read?what=colors", "/settings/read", "colors", {
		assetKind: "full_logo",
	});
	assert.equal(suggested.status, "ok", JSON.stringify(suggested));
	assert.equal(suggested.value.suggestedPrimary, "#2E7D32");
	for (const [action, args] of [
		["requestAssetUpload", [{ slot: "mark", mediaType: "image/png", byteLength: logo.length, altText: "x" }]],
		["finalizeAssetUpload", [{ uploadId: ticket.value.uploadId, slot: "mark", altText: "x", expectedRevision: "2" }]],
		["saveBrand", [{ expectedRevision: "2", patch: { assets: { full_logo: null } } }]],
	]) {
		const denial = await act(null, "/settings/brand", brandActions, action, args, member.cookie);
		assert.deepEqual([denial.status, denial.error?.code], ["refused", "access_denied"], action);
	}
	const colorDenial = await read(null, "/settings/read", "colors", { assetKind: "full_logo" }, member.cookie);
	assert.deepEqual([colorDenial.value.status, colorDenial.value.error?.code], ["refused", "access_denied"]);
	assert.equal((await asset(null, "PUT", ticket.value.uploadId, member.cookie, logo)).status, 403);
	for (const cookie of [member.cookie, ""]) {
		assert.equal((await asset(null, "GET", fileId, cookie)).status, 404);
		assert.equal((await asset(null, "GET", fileId, cookie, undefined, held)).status, 404, "a revoked viewer got 304");
	}
	const removed = await act(
		"POST settings.brand.removeAsset",
		"/settings/brand",
		"apps/web/src/features/settings/brand/actions.ts",
		"saveBrand",
		[{ expectedRevision: "2", patch: { assets: { full_logo: null } } }],
	);
	assert.equal(removed.status, "ok", JSON.stringify(removed));
	assert.equal(removed.value.assets.full_logo, null);
	assert.equal((await asset(null, "GET", fileId, owner.cookie)).status, 404, "a removed file is not served");
	const removedTag = await asset(null, "GET", fileId, owner.cookie, undefined, held);
	assert.equal(removedTag.status, 404, "a removed file revalidated");

	const phases = "apps/web/src/features/phases/actions.ts";
	const plantRevision = async () =>
		(await admin.execute(sql`SELECT revision::text AS r FROM plant WHERE id=${plant.id}`)).rows[0].r;
	const declared = await act("POST phases.declarePhase", "/intelligence/journey", phases, "declarePhase", [
		randomUUID(),
		await plantRevision(),
		3,
	]);
	assert.equal(declared.status, "ok", JSON.stringify(declared));
	const movedBack = await act("POST phases.movePhase", "/intelligence/journey", phases, "movePhase", [
		randomUUID(),
		declared.value.state.revision,
		2,
		"Back to forming the launch team",
	]);
	assert.equal(movedBack.status, "ok", JSON.stringify(movedBack));

	await admin.execute(sql`UPDATE account SET personal_timezone='America/Chicago' WHERE id=${owner.accountId}`);
	const care = "apps/web/src/features/intelligence/actions.ts";
	const steady = { spiritual: "steady", family: "steady", financial: "steady", pace: "steady" };
	const checkedIn = await act("POST intelligence.saveCheckIn", "/me/check-in", care, "saveCheckIn", [
		randomUUID(),
		"0",
		steady,
		"Rested this week",
	]);
	assert.equal(checkedIn.status, "ok", JSON.stringify(checkedIn));
	let careRevision = checkedIn.value.revision;
	const corrected = await act("POST intelligence.correctCheckIn", "/me/check-in", care, "correctCheckIn", [
		randomUUID(),
		careRevision,
		checkedIn.value.week.id,
		{ ...steady, pace: "strained" },
		"",
	]);
	assert.equal(corrected.status, "ok", JSON.stringify(corrected));
	careRevision = corrected.value.revision;
	const olderWeeks = await read("GET /me/check-in/read?what=history", "/me/check-in/read", "history", { page: 2 });
	assert.equal(olderWeeks.status, "ok", JSON.stringify(olderWeeks));

	const sigs = "apps/web/src/features/intelligence/signals-actions.ts";
	const answered = await act("POST intelligence.attestSignal", "/intelligence/attestations", sigs, "attestSignal", [
		randomUUID(),
		"0",
		{ key: "prayer_rhythm_established", value: "yes", detail: "Weekly" },
	]);
	assert.equal(answered.status, "ok", JSON.stringify(answered));
	const renewed = await act("POST intelligence.reaffirmSignal", "/intelligence/attestations", sigs, "reaffirmSignal", [
		randomUUID(),
		answered.value.signal.revision,
		{ key: "prayer_rhythm_established", expectedValue: "yes" },
	]);
	assert.equal(renewed.status, "ok", JSON.stringify(renewed));
	const fixed = await act("POST intelligence.correctSignal", "/intelligence/attestations", sigs, "correctSignal", [
		randomUUID(),
		renewed.value.signal.revision,
		{ action: "correct", key: "prayer_rhythm_established", value: "not_yet" },
	]);
	assert.equal(fixed.status, "ok", JSON.stringify(fixed));
	const candidate = await person("Candidate Person");
	const day = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
	const recorded = await act(
		"POST intelligence.attestCandidate",
		"/intelligence/attestations",
		sigs,
		"attestCandidate",
		[
			randomUUID(),
			"0",
			{ personId: candidate.id, periodStart: day(70), periodEnd: day(2), attended: true, volunteered: true },
		],
	);
	assert.equal(recorded.status, "ok", JSON.stringify(recorded));
	const retracted = await act(
		"POST intelligence.correctCandidate",
		"/intelligence/attestations",
		sigs,
		"correctCandidate",
		[randomUUID(), recorded.value.candidate.revision, { action: "retract", personId: candidate.id }],
	);
	assert.equal(retracted.status, "ok", JSON.stringify(retracted));

	async function documentHostLimits() {
		const wordFile = (size, line) => {
			const xml = `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${wordParagraph(line)}</w:body></w:document>`;
			const build = (padding) =>
				storedZip([
					{ name: "word/document.xml", data: xml },
					{ name: "word/media/image1.png", data: randomBytes(padding) },
				]);
			const bytes = build(size - build(0).length);
			assert.equal(bytes.length, size);
			return bytes;
		};
		const importFile = async (body, title, extra = {}) => {
			const query = new URLSearchParams({ title, format: "docx", expectedRevision: "0", requestKey: randomUUID() });
			const r = await fetch(`${origin}/documents/written/import?${query}`, {
				method: "POST",
				headers: {
					"content-type": "application/octet-stream",
					cookie: owner.cookie,
					origin,
					"sec-fetch-site": "same-origin",
				},
				body,
				...extra,
			});
			assert.equal(r.status, 200, `import ${title}: HTTP ${r.status}`);
			return r.json();
		};
		const tooLarge = { status: "refused", code: "invalid_input", problem: "The file must be 10 MB or smaller." };
		const over = wordFile(IMPORT_BYTES_MAX + 1, "Just over");
		const fileRows = async () =>
			(
				await admin.execute(
					sql`SELECT (SELECT count(*) FROM file_object)::int AS files, (SELECT count(*) FROM document)::int AS documents`,
				)
			).rows[0];
		const before = await fileRows();
		const signedOut = await fetch(`${origin}/documents/written/import?title=Signed+out&format=text`, {
			method: "POST",
			headers: { "content-type": "application/octet-stream", origin, "sec-fetch-site": "same-origin" },
			redirect: "manual",
			body: over,
		});
		assert.equal(signedOut.status, 200, `signed-out import: HTTP ${signedOut.status}`);
		assert.equal(signedOut.headers.get("cache-control"), "private, no-store");
		assert.deepEqual(await signedOut.json(), { status: "refused", code: "access_denied" });
		assert.deepEqual(await fileRows(), before, "a signed-out import writes nothing");
		assert.deepEqual(await importFile(over, ""), tooLarge, "a length header just over the limit");
		const streamed = new ReadableStream({
			start(controller) {
				for (let at = 0; at < over.length; at += 1024 * 1024) controller.enqueue(over.subarray(at, at + 1024 * 1024));
				controller.close();
			},
		});
		assert.deepEqual(await importFile(streamed, "", { duplex: "half" }), tooLarge, "no length header");
		const marker = `Exactly ten ${randomUUID()}`;
		const exact = await importFile(wordFile(IMPORT_BYTES_MAX, marker), "Exactly the limit");
		assert.equal(exact.status, "ok", JSON.stringify(exact));
		assert.equal(exact.value.revision, "1");
		assert.match(JSON.stringify(exact.value.body), new RegExp(marker));

		const storedBody = async (documentId) =>
			JSON.parse(
				(
					await admin.execute(
						sql`SELECT r.body FROM document d JOIN document_revision r ON r.id=d.current_revision_id WHERE d.id=${documentId}::uuid`,
					)
				).rows[0].body,
			);
		const euros = (room) => {
			const paragraph = { type: "paragraph", content: [{ type: "text", text: "€".repeat(19_000) }] };
			return Array.from({ length: Math.floor(room / JSON.stringify(paragraph).length) }, () => paragraph);
		};
		const bytesOf = (value) => Buffer.byteLength(JSON.stringify(value));

		const start = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Start." }] }] };
		const writtenBody = { ...start, content: [...start.content, ...euros(BODY_JSON_MAX - 40_000)] };
		const writtenLength = JSON.stringify(writtenBody).length;
		assert.ok(writtenLength > 1_900_000 && writtenLength < BODY_JSON_MAX, `written body is ${writtenLength}`);
		assert.ok(bytesOf(writtenBody) > 3_000_000, "the written save is over 3 MB on the wire");
		const written = await act(
			null,
			"/documents/written/new",
			"apps/web/src/features/documents/actions.ts",
			"saveOwnedDocument",
			[{ title: "Near the body limit", body: writtenBody, expectedRevision: "0" }],
		);
		assert.equal(written.status, "ok", JSON.stringify(written).slice(0, 500));
		assert.equal(JSON.stringify(await storedBody(written.value.id)).length, writtenLength);

		const church = await churchDocument("commitment-card");
		const base = await storedBody(church);
		const churchSave = {
			...base,
			body: {
				...base.body,
				content: [...base.body.content, ...euros(BODY_JSON_MAX - 60_000 - JSON.stringify(base).length)],
			},
		};
		const churchLength = JSON.stringify(churchSave).length;
		assert.ok(churchLength > 1_900_000, `Church body is ${churchLength}`);
		assert.ok(bytesOf(churchSave) > 3_000_000, "the Church save is over 3 MB on the wire");
		const [{ revision: churchRevision }] = (
			await admin.execute(sql`SELECT revision::text AS revision FROM document WHERE id=${church}::uuid`)
		).rows;
		const savedChurch = await act(
			null,
			`/documents/church/${church}`,
			"apps/web/src/features/documents/church/actions.ts",
			"saveChurchDocument",
			[church, churchRevision, churchSave],
		);
		assert.equal(savedChurch.status, "saved", JSON.stringify(savedChurch).slice(0, 500));
		assert.equal(JSON.stringify(await storedBody(church)).length, churchLength);
	}
	await documentHostLimits();

	for (let i = 0; i < 12; i++)
		assert.equal(
			(
				await act(null, "/intelligence/journey", phases, "movePhase", [
					randomUUID(),
					await plantRevision(),
					i % 2 ? 2 : 1,
					`Grown move ${i}`,
				])
			).status,
			"ok",
		);
	for (let i = 0; i < 12; i++) {
		const grown = await act(null, "/me/check-in", care, "saveCheckIn", [
			randomUUID(),
			careRevision,
			{ ...steady, pace: i % 2 ? "steady" : "struggling" },
			`Grown note ${i}`,
		]);
		assert.equal(grown.status, "ok", JSON.stringify(grown));
		careRevision = grown.value.revision;
	}
	for (let i = 0; i < 30; i++) await person(`Grown ${String(i).padStart(2, "0")}`);
	for (let i = 0; i < 5; i++) maria = await note(maria, `Grown note ${i}`);
	for (let i = 0; i < 30; i++) await task(`Grown task ${i}`);
	await notices(80);
	for (let i = 0; i < 12; i++) await wikiArticle(`census-grown-${i}`, i + 2);
	assert.equal(await openReviews(), 2, "the open read brings both cards' reviews");
	for (let i = 2; i < 8; i++) await reviewCard(`Census ${i}`);
	assert.equal(await openReviews(), 8, "the open read brings every card's review");
	for (let i = 0; i < 30; i++) await teams(teamsWriter.create, { input: { name: `Grown ministry ${i}` } });
	for (let i = 0; i < 8; i++) await staff(`Grown role ${i}`);
	for (let i = 0; i < 12; i++) await meeting("team_meeting", { team: ministry.id });
	for (const id of ["budget-worksheet", "commitment-card", "guest-sign-in-sheet"])
		for (let i = 0; i < 4; i++) await churchDocument(id);
	for (const m of [visionMeeting, boardMeeting])
		await admin.execute(sql`UPDATE meeting SET agenda=${sections(40)}::jsonb WHERE id=${m}`);
	for (let i = 0; i < 100; i++) {
		const who = (await person(`Listed ${String(i).padStart(3, "0")}`)).id;
		await guest(visionMeeting, who);
		await guest(boardMeeting, who);
	}
	const tasks = "apps/web/src/features/tasks/actions.ts";
	const checklist = CATALOG.checklists.find((k) => k.key === "vision-meeting-preparation");
	await get("GET /tasks (checklists)", "/tasks", owner.cookie);
	const imported = await act("POST tasks.importTemplate", "/tasks", tasks, "importTemplate", [
		randomUUID(),
		{ catalogVersion: CATALOG.version, checklistKey: checklist.key, itemKeys: checklist.items.map((i) => i.key) },
	]);
	assert.equal(imported.status, "ok", JSON.stringify(imported));
	await get("GET /tasks (checklists)", "/tasks", owner.cookie);
	for (const toPhase of [1, 2]) {
		const moved = await act(null, "/intelligence/journey", phases, "movePhase", [
			randomUUID(),
			await plantRevision(),
			toPhase,
			`Checklist move ${toPhase}`,
		]);
		assert.equal(moved.status, "ok", JSON.stringify(moved));
	}
	await sendingChurch("Cedar Sending Church");
	await saveWritten(
		nativeFromText(Array.from({ length: 400 }, (_, i) => `Line ${i + 1}`).join("\n")),
		writtenDocument.id,
		writtenDocument.revision,
	);
	for (const [name, path, cookie, status, headers] of pages) await get(name, path, cookie, status, headers);
	const composed = await read("GET /communication/read?what=context", "/communication/read", "context", {
		meetingId: visionMeeting,
	});
	assert.equal(composed.status, "ok", JSON.stringify(composed));
	assert.equal(composed.value.guests.length, 103);

	const bucketOrigin = `127.0.0.1:${bucket.address().port}`;
	const bytesOnly = async (path, expected, storageKey) => {
		const r = await fetch(origin + path, { headers: { cookie: owner.cookie }, redirect: "manual" });
		const body = Buffer.from(await r.arrayBuffer());
		assert.equal(r.status, 200, `${path}: HTTP ${r.status}`);
		assert.equal(r.headers.get("location"), null, `${path} answered with a Location`);
		assert.ok(body.equals(expected), `${path} answered other bytes than the stored ones`);
		const head = [...r.headers].map(([k, v]) => `${k}: ${v}`).join("\n");
		for (const hidden of [storageKey, bucketOrigin, "census-private", "x-amz-", "bearer"])
			assert.ok(!head.toLowerCase().includes(hidden.toLowerCase()), `${path} headers carry ${hidden}:\n${head}`);
	};
	const accountRevision = async (id) =>
		(await admin.execute(sql`SELECT revision::text AS revision FROM account WHERE id=${id}`)).rows[0].revision;
	const avatarTicket = await act(null, "/settings", settings, "requestAvatarUpload", [
		{ mime: "image/png", byteLength: logo.length },
	]);
	assert.equal(avatarTicket.status, "ok", JSON.stringify(avatarTicket));
	const avatarPath = `/api/accounts/${owner.accountId}/avatar/${avatarTicket.value.uploadId}`;
	const avatarStored = await fetch(origin + avatarPath, {
		method: "PUT",
		headers: { cookie: owner.cookie, origin, "content-type": "image/png" },
		body: logo,
	});
	assert.equal(avatarStored.status, 204, await avatarStored.text());
	const avatarSaved = await act(null, "/settings", settings, "finalizeAvatar", [
		{
			requestKey: randomUUID(),
			expectedRevision: await accountRevision(owner.accountId),
			input: { uploadId: avatarTicket.value.uploadId },
		},
	]);
	assert.equal(avatarSaved.status, "ok", JSON.stringify(avatarSaved));
	const storageKeyOf = async (id) =>
		(await admin.execute(sql`SELECT opaque_key FROM file_object WHERE id=${id}::uuid`)).rows[0].opaque_key;
	await bytesOnly(avatarPath, logo, await storageKeyOf(avatarTicket.value.uploadId));

	const stagedId = randomUUID(),
		stagedKey = `private/${plant.id}/${stagedId}`;
	objects.set(`/census-private/${stagedKey}`, logo);
	await admin.execute(sql`INSERT INTO file_object(id,tenant_id,purpose,opaque_key,media_type,max_bytes,state,upload_key,claim_generation,expires_at)
		VALUES(${stagedId}::uuid,${plant.id}::uuid,'assistant_staging',${stagedKey},'image/png',${logo.length},'pending',${`evry-attachment/${census}/${stagedId}`},0,clock_timestamp()+interval '1 hour')`);
	const stagedReview = {
		target: { kind: "person", id: maria.id, label: "Maria Santos" },
		changes: [{ field: "photo", before: null, after: "priya.png" }],
	};
	const [{ id: photoProposal }] = (
		await admin.execute(sql`INSERT INTO proposal(tenant_id,account_id,conversation_id,operation,input,review,digest,state,expires_at)
			VALUES(${plant.id},${owner.accountId},${census},'people.setPersonPhoto',${JSON.stringify({ input: { personId: maria.id, uploadId: stagedId } })}::jsonb,
				${JSON.stringify(stagedReview)}::jsonb,${"0".repeat(64)},'pending',clock_timestamp()+interval '1 day') RETURNING id`)
	).rows;
	await bytesOnly(`/api/evry/proposals/${photoProposal}/photo`, logo, stagedKey);

	const budgetKey = createHmac("sha256", secret).update("invitation-budget").digest();
	const budgetForms = [budgetKey.toString("hex"), budgetKey.toString("base64"), budgetKey.toString("base64url")];
	const invitationReply = async (path, body, cookie) => {
		const r = await fetch(origin + path, {
			method: "POST",
			headers: { cookie, origin, "content-type": "application/json" },
			body: JSON.stringify(body),
		});
		const text = await r.text();
		const head = [...r.headers].map(([k, v]) => `${k}: ${v}`).join("\n");
		for (const form of budgetForms)
			for (const [where, value] of [
				["body", text],
				["headers", head],
			])
				assert.ok(
					!value.toLowerCase().includes(form.toLowerCase()),
					`${path} ${body.op} ${where} carry the budget key`,
				);
		assert.equal(r.status, 200, `${path} ${body.op}: HTTP ${r.status} ${text}`);
		return JSON.parse(text);
	};
	const invitee = await account("Invitee");
	const seatProof = randomBytes(32).toString("base64url"),
		seatInvitation = randomUUID();
	await admin.execute(
		sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,inviter_id,role,token_hash,state,created_at) VALUES(${seatInvitation},${plant.id},'seat',${invitee.email},${owner.accountId},'member',${createHash("sha256").update(seatProof).digest("hex")},'pending',clock_timestamp())`,
	);
	const described = await invitationReply("/api/invitation", { op: "read", proof: seatProof }, invitee.cookie);
	assert.equal(described.session, "active", JSON.stringify(described));
	assert.equal(described.description.status, "pending", JSON.stringify(described));
	assert.equal(described.description.invitationId, seatInvitation);
	const seated = await invitationReply(
		"/api/invitation",
		{
			op: "accept_seat",
			command: {
				requestKey: randomUUID(),
				expectedRevision: described.description.revision,
				input: { invitationId: seatInvitation, proof: seatProof },
			},
		},
		invitee.cookie,
	);
	assert.equal(seated.status, "ok", JSON.stringify(seated));
	const signedOutRead = await invitationReply("/api/invitation", { op: "read", proof: seatProof }, "");
	assert.equal(signedOutRead.session, "signed_out");
	const connection = await invitationReply(
		"/api/connections/invitation",
		{ op: "read", invitationId: randomUUID(), proof: randomBytes(32).toString("base64url") },
		owner.cookie,
	);
	assert.deepEqual(connection, { kind: "unavailable" });

	const sessionOf = async (cookie) => (await fetch(origin + "/api/auth/get-session", { headers: { cookie } })).json();
	const withCookies = (cookie, setCookies) => {
		const jar = new Map(cookie.split("; ").map((pair) => [pair.split("=")[0], pair]));
		for (const set of setCookies) {
			const pair = set.split(";")[0];
			const name = pair.split("=")[0];
			if (pair === `${name}=` || /max-age=0/i.test(set)) jar.delete(name);
			else jar.set(name, pair);
		}
		return [...jar.values()].join("; ");
	};
	const newPassword = "Requests-changed-" + randomBytes(6).toString("hex");
	const changed = await actReply(
		null,
		"/settings",
		settings,
		"changePassword",
		[{ currentPassword: member.password, newPassword, confirmPassword: newPassword }],
		member.cookie,
	);
	assert.deepEqual(
		[changed.result.status, changed.result.action, changed.result.accountId],
		["succeeded", "password_changed", member.accountId],
		JSON.stringify(changed.result),
	);
	const changedCookie = withCookies(member.cookie, changed.setCookies);
	assert.notEqual(changedCookie, member.cookie, "the password change set no new session cookie");
	const afterChange = await sessionOf(changedCookie);
	assert.equal(afterChange?.status, "active", JSON.stringify(afterChange));
	assert.equal(afterChange.accountId, member.accountId);
	assert.notEqual(afterChange.sessionId, member.sessionId, "the password change kept the old session");
	const settingsPage = await fetch(origin + "/settings", { headers: { cookie: changedCookie }, redirect: "manual" });
	assert.equal(settingsPage.status, 200, "the new session cookie does not sign in");
	assert.ok((await settingsPage.text()).includes(member.accountId), "the new session renders another account");
	const oldPage = await fetch(origin + "/settings", { headers: { cookie: member.cookie }, redirect: "manual" });
	assert.equal(oldPage.status, 307, "the pre-change cookie still signs in");
	assert.match(oldPage.headers.get("location") ?? "", /\/signin/);
	const oldSession = await sessionOf(member.cookie);
	assert.deepEqual(oldSession, { status: "unauthenticated" }, "the pre-change cookie still has a session");

	server.kill("SIGTERM");
	await exited;
} finally {
	if (server?.exitCode === null) server.kill("SIGKILL");
	bucket?.close();
	await database.close();
}
