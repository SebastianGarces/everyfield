import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { crc32, deflateSync, inflateRawSync } from "node:zlib";
import { button, RUN } from "./owner.mjs";
import { sql } from "./evry.mjs";
import { act } from "./rows.mjs";

export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

export async function fetchAs(s, path, options = {}) {
	const response = await s.page.context().request.fetch(new URL(path, s.page.url()).href, {
		maxRedirects: 0,
		failOnStatusCode: false,
		...options,
	});
	return { status: response.status(), headers: response.headers(), body: await response.body() };
}

export async function download(s, click) {
	const [file] = await Promise.all([s.page.waitForEvent("download", { timeout: 30_000 }), click()]);
	return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) };
}

export function parseCsv(text) {
	const rows = [];
	let row = [];
	let cell = "";
	let quoted = false;
	const body = text.replace(/^\ufeff/, "");
	for (let i = 0; i < body.length; i += 1) {
		const ch = body[i];
		if (quoted) {
			if (ch === '"' && body[i + 1] === '"') ((cell += '"'), (i += 1));
			else if (ch === '"') quoted = false;
			else cell += ch;
		} else if (ch === '"') quoted = true;
		else if (ch === ",") (row.push(cell), (cell = ""));
		else if (ch === "\n" || ch === "\r") {
			if (ch === "\r" && body[i + 1] === "\n") i += 1;
			row.push(cell);
			rows.push(row);
			((row = []), (cell = ""));
		} else cell += ch;
	}
	if (cell || row.length) rows.push([...row, cell]);
	const [header, ...records] = rows;
	return records.map((r) => Object.fromEntries(header.map((key, at) => [key, r[at] ?? ""])));
}

export const csvOf = (header, records) =>
	[header, ...records.map((r) => header.map((key) => r[key] ?? ""))]
		.map((r) => r.map((v) => (/[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v)).join(","))
		.join("\r\n") + "\r\n";

export function unzip(bytes) {
	const files = new Map();
	let end = bytes.length - 22;
	while (end >= 0 && bytes.readUInt32LE(end) !== 0x06054b50) end -= 1;
	assert.ok(end >= 0, "not a zip file");
	let at = bytes.readUInt32LE(end + 16);
	for (let n = bytes.readUInt16LE(end + 10); n > 0; n -= 1) {
		const method = bytes.readUInt16LE(at + 10);
		const size = bytes.readUInt32LE(at + 20);
		const nameLength = bytes.readUInt16LE(at + 28);
		const skip = nameLength + bytes.readUInt16LE(at + 30) + bytes.readUInt16LE(at + 32);
		const name = bytes.subarray(at + 46, at + 46 + nameLength).toString();
		const local = bytes.readUInt32LE(at + 42);
		const start = local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28);
		const raw = bytes.subarray(start, start + size);
		files.set(name, method === 8 ? inflateRawSync(raw) : raw);
		at += 46 + skip;
	}
	return files;
}

const xmlText = (xml) =>
	xml
		.replace(/<\/w:p>|<\/a:p>|<\/si>|<\/c>/g, "\n")
		.replace(/<w:tab\/>/g, " ")
		.replace(/<[^>]+>/g, "")
		.replaceAll("&amp;", "&")
		.replaceAll("&lt;", "<")
		.replaceAll("&gt;", ">")
		.replaceAll("&quot;", '"')
		.replaceAll("&apos;", "'");

export async function textOf(format, bytes) {
	if (format === "docx") {
		const files = unzip(bytes);
		const parts = [...files.keys()].filter((k) => /^word\/(document|header\d*|footer\d*)\.xml$/.test(k)).sort();
		return squash(parts.map((k) => xmlText(files.get(k).toString())).join("\n"));
	}
	if (format === "xlsx") {
		const files = unzip(bytes);
		const parts = [...files.keys()].filter((k) => /^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/.test(k));
		return squash(parts.map((k) => xmlText(files.get(k).toString())).join("\n"));
	}
	assert.equal(bytes.subarray(0, 5).toString(), "%PDF-", "not a PDF");
	const pdfjs = await import("../../../apps/web/node_modules/pdfjs-dist/legacy/build/pdf.mjs");
	const task = pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, verbosity: 0 });
	const doc = await task.promise;
	const pages = [];
	for (let n = 1; n <= doc.numPages; n += 1)
		pages.push((await (await doc.getPage(n)).getTextContent()).items.map((i) => i.str).join(" "));
	await task.destroy();
	return squash(pages.join("\n"));
}

export const squash = (text) => text.replace(/\s+/g, " ").trim();

export function holdsNoSlice(body, bytes, label) {
	if (!bytes?.length) return;
	const size = Math.min(16, bytes.length);
	for (let at = 0; at + size <= bytes.length; at += Math.max(1, Math.floor(bytes.length / 64))) {
		const slice = bytes.subarray(at, at + size);
		if (/^[\s\x00]*$/.test(slice.toString("latin1"))) continue;
		assert.equal(body.includes(slice), false, `${label}: the refused body holds bytes ${at}..${at + size} of the file`);
	}
}

async function personDetail(s, name) {
	await s.go(`/people?q=${encodeURIComponent(name)}`);
	await s.main().getByRole("link", { name, exact: true }).first().click();
	await s.page.waitForURL(/\/people\/[0-9a-f-]{36}$/);
	await s.main().getByRole("heading", { level: 1, name }).waitFor();
	return s.text();
}

const phoneOf = (run, n) => `(512) ${300 + n}-${String(parseInt(run, 36) % 10000).padStart(4, "0")}`;

const IMPORTED = (run) => [
	{
		first_name: "Imani",
		last_name: `Parity${run}`,
		email: `imani.${run}@example.test`,
		phone: phoneOf(run, 1),
		street: "14 Elm St",
		city: "Austin",
		state: "TX",
		postal_code: "78701",
		country: "US",
		source: "website",
		source_details: `Signed up online ${run}`,
		notes: `Wants to serve with kids ${run}`,
	},
	{
		first_name: "Tomas",
		last_name: `Parity${run}`,
		email: `tomas.${run}@example.test`,
		phone: phoneOf(run, 2),
		street: "",
		city: "Round Rock",
		state: "TX",
		postal_code: "",
		country: "US",
		source: "personal_referral",
		source_details: "",
		notes: "",
	},
	{ first_name: "", last_name: "", email: `nobody.${run}@example.test`, source: "website" },
];

const IMPORT_ROWS = [
	act(
		"owner",
		"People import",
		"download the template, fill three rows (one without a name), preview and import",
		"the preview names row 3 as needing a name; the two good rows show on People and their pages with the file's values; row 3 is not saved",
		async ({ as, state }) => {
			const s = await (await as("owner")).go("/people/import");
			const template = await download(s, () => s.main().getByRole("link", { name: "Download template" }).click());
			const header = template.bytes
				.toString()
				.replace(/^\ufeff/, "")
				.trim()
				.split(",");
			assert.deepEqual(header, [
				"first_name",
				"last_name",
				"email",
				"phone",
				"street",
				"city",
				"state",
				"postal_code",
				"country",
				"source",
				"source_details",
				"notes",
			]);
			const rows = IMPORTED(RUN);
			state.imported = rows.slice(0, 2);
			await s
				.main()
				.locator('input[type="file"]')
				.setInputFiles({
					name: `parity-${RUN}.csv`,
					mimeType: "text/csv",
					buffer: Buffer.from(csvOf(header, rows)),
				});
			await s.sees("Need a fix", 30_000);
			await s.shot("import-preview");
			const preview = await s.text();
			assert.match(preview, /Ready\s*2/);
			assert.match(preview, /Need a fix\s*1/);
			assert.match(preview, /Row 3 Not imported Add a first or last name/);
			await button(s.page.locator("main"), "Import 2 people").click();
			await s.sees("Added", 60_000);
			assert.match(await s.text(), /Added\s*2/);
			for (const row of state.imported) {
				const page = await personDetail(s, `${row.first_name} ${row.last_name}`);
				for (const value of [row.email, row.phone, row.city, row.state, row.source_details, row.notes].filter(Boolean))
					assert.ok(page.includes(value), `${row.first_name}'s page lacks ${value}`);
				if (row.street) assert.ok(page.includes(`${row.street}`), `${row.first_name}'s page lacks the street`);
				assert.ok(page.includes(row.source === "website" ? "Website" : "Personal referral"));
			}
			await s.go(`/people?q=${encodeURIComponent(`nobody.${RUN}`)}`);
			await s.lacks(`nobody.${RUN}`);
			assert.equal(
				await s
					.main()
					.getByRole("link", { name: new RegExp(`Parity${RUN}`) })
					.count(),
				0,
			);
		},
	),
];

const SOURCE_LABEL = {
	personal_referral: "Personal referral",
	social_media: "Social media",
	vision_meeting: "Vision meeting",
	website: "Website",
	event: "Event",
	partner_church: "Partner church",
	meeting_guest_list: "Meeting guest list",
	other: "Other",
};
const stageLabel = (key) => key.charAt(0).toUpperCase() + key.slice(1).replaceAll("_", " ");
const nameOf = (row) => [row.first_name, row.last_name].filter(Boolean).join(" ");

async function peopleList(s) {
	await s.go("/people");
	await s.main().getByRole("link", { name: /\S/ }).first().waitFor();
	const text = await s.text();
	const total = Number(/Showing \d+–\d+ of (\d+) /.exec(text)?.[1]);
	const links = await s
		.main()
		.locator('a[href^="/people/"]')
		.evaluateAll((as) =>
			as
				.filter((a) => /^\/people\/[0-9a-f-]{36}$/.test(a.getAttribute("href")))
				.map((a) => ({ name: a.textContent.trim(), href: a.getAttribute("href") })),
		);
	assert.equal(links.length, total, `the People list shows ${links.length} links of ${total} people`);
	return links;
}

async function screenValues(s, href) {
	await s.go(href);
	await s.main().getByRole("heading", { level: 1 }).waitFor();
	const link = async (scheme) =>
		(
			await s
				.main()
				.locator(`a[href^="${scheme}:"]`)
				.first()
				.getAttribute("href", { timeout: 1000 })
				.catch(() => null)
		)?.slice(scheme.length + 1) ?? "";
	return { text: await s.text(), email: await link("mailto"), phone: await link("tel") };
}

export async function exportPeople(s) {
	await s.go("/people");
	await button(s.main(), "Export CSV").click();
	const dialog = s.page.getByRole("dialog", { name: "Export people" });
	const file = await download(s, () => button(dialog, "Download CSV").click());
	await button(dialog, "Close")
		.click()
		.catch(() => s.page.keyboard.press("Escape"));
	return { ...file, rows: parseCsv(file.bytes.toString()) };
}

export function peopleExportMatches(role) {
	return act(
		role,
		"People export",
		"export people and read every person on People",
		"the file holds exactly the people People lists, and each value matches their page",
		async ({ as, state }) => {
			const s = await as(role);
			const listed = await peopleList(s);
			const file = await exportPeople(s);
			assert.match(file.name, /^people-\d{4}-\d{2}-\d{2}\.csv$/);
			assert.deepEqual(
				file.rows.map(nameOf).sort(),
				listed.map((l) => l.name).sort(),
				"the export and the People list hold different people",
			);
			assert.deepEqual(Object.keys(file.rows[0]), [
				"first_name",
				"last_name",
				"email",
				"phone",
				"street",
				"city",
				"state",
				"postal_code",
				"country",
				"status",
				"source",
				"source_details",
				"notes",
				"tags",
				"created_at",
			]);
			for (const row of file.rows) {
				const person = listed.find((l) => l.name === nameOf(row));
				const screen = await screenValues(s, person.href);
				const who = `${role}: ${person.name}`;
				assert.equal(row.email, screen.email, `${who} email`);
				assert.equal(row.phone.replace(/\D/g, ""), screen.phone.replace(/\D/g, ""), `${who} phone`);
				const shown = [
					row.street,
					[row.city, row.state].filter(Boolean).join(", "),
					row.postal_code,
					row.country,
					row.source_details,
					row.notes,
					SOURCE_LABEL[row.source],
					stageLabel(row.status),
					...row.tags.split(";").filter(Boolean),
				].filter(Boolean);
				for (const value of shown) assert.ok(screen.text.includes(value), `${who}: the page does not show "${value}"`);
				if (!row.notes)
					assert.equal(/\bSummary\b/.test(screen.text), false, `${who}: the page shows a summary the file lacks`);
			}
			state.exports = { ...state.exports, [role]: file };
		},
	);
}

export function exportRefused(role, path, screen = "People export", expectStatus = 403) {
	return act(role, screen, `fetch ${path}`, `refused ${expectStatus} with an empty body`, async ({ as }) => {
		const s = await (await as(role)).go("/");
		const seen = await fetchAs(s, path);
		assert.equal(seen.status, expectStatus);
		assert.equal(seen.body.length, 0, `the refusal holds ${seen.body.length} bytes`);
	});
}

export function pipelineRows(text) {
	const lines = text.replace(/^﻿/, "").split("\r\n");
	const at = lines.findIndex((l) => l.startsWith("record,"));
	assert.ok(at > 0, "the pipeline export has no header row");
	return parseCsv(lines.slice(at).join("\r\n"));
}

export async function exportPipeline(s) {
	await s.go("/organization/pipeline");
	await button(s.main(), "Export").click();
	const dialog = s.page.getByRole("dialog", { name: "Export pipeline" });
	const file = await download(s, () => button(dialog, "Download CSV").click());
	await s.page.keyboard.press("Escape");
	return { ...file, people: pipelineRows(file.bytes.toString()).filter((r) => r.record === "person") };
}

async function pipelineScreen(s) {
	const people = [];
	for (const view of ["", "?view=retired"]) {
		await s.go(`/organization/pipeline${view}`);
		await s
			.main()
			.getByRole("link", { name: /^Retired \(\d+\)$/ })
			.waitFor();
		people.push(
			...(await s
				.main()
				.locator('a[href^="/organization/pipeline/"]')
				.evaluateAll((as) =>
					as
						.filter((a) => /^\/organization\/pipeline\/[0-9a-f-]{36}$/.test(a.getAttribute("href")))
						.map((a) => ({ name: a.textContent.trim(), href: a.getAttribute("href") })),
				)),
		);
	}
	return people;
}

const pipelinePerson = (run) => [
	{ Name: `Ayo Pipeline${run}`, Email: `ayo.${run}@example.test`, Stage: "Potential leader" },
	{ Name: `Bea Pipeline${run}`, Email: `bea.${run}@example.test`, Stage: "Apprentice" },
	{ Name: `Cy Pipeline${run}`, Email: "not-an-email", Stage: "Apprentice" },
];

const PIPELINE_ROWS = [
	act(
		"graceOwner",
		"Pipeline import",
		"upload a CSV of three people (one with a bad email), preview and import",
		"row 3 is refused; the two good rows show on the pipeline at their stage with the file's email",
		async ({ as, state }) => {
			const s = await (await as("graceOwner")).go("/organization/pipeline/import");
			const rows = pipelinePerson(RUN);
			await s
				.main()
				.locator('input[type="file"]')
				.setInputFiles({
					name: `pipeline-${RUN}.csv`,
					mimeType: "text/csv",
					buffer: Buffer.from(csvOf(["Name", "Email", "Stage"], rows)),
				});
			await s.sees("Need a fix", 30_000);
			await s.shot("pipeline-import-preview");
			const preview = await s.text();
			assert.match(preview, /Ready\s*2/);
			assert.match(preview, /Need a fix\s*1/);
			await button(s.main(), "Import 2 people").click();
			await s.sees("Added", 60_000);
			assert.match(await s.text(), /Added\s*2/);
			const screen = await pipelineScreen(s);
			for (const row of rows.slice(0, 2)) {
				const person = screen.find((p) => p.name === row.Name);
				assert.ok(person, `${row.Name} is not on the pipeline`);
				await s.go(person.href);
				const text = await s.text();
				assert.ok(text.includes(`Stage ${row.Stage}`), `${row.Name} is not at ${row.Stage}`);
				assert.ok(text.includes(`Email ${row.Email}`), `${row.Name}'s page lacks ${row.Email}`);
			}
			assert.equal(screen.filter((p) => p.name === rows[2].Name).length, 0, "the refused row was saved");
			state.pipelinePeople = rows.slice(0, 2);
		},
	),
	act(
		"graceOwner",
		"Pipeline export",
		"export the pipeline and read every person on the board and retired list",
		"the file holds exactly the pipeline's people, each at the stage and with the contact details their page shows",
		async ({ as }) => {
			const s = await as("graceOwner");
			const screen = await pipelineScreen(s);
			const file = await exportPipeline(s);
			assert.match(file.name, /^pipeline-\d{4}-\d{2}-\d{2}\.csv$/);
			assert.deepEqual(file.people.map((p) => p.name).sort(), screen.map((p) => p.name).sort());
			for (const row of file.people) {
				const person = screen.find((p) => p.name === row.name);
				await s.go(person.href);
				const text = await s.text();
				assert.ok(text.includes(`Stage ${row.stage}`), `${row.name}: the page is not at ${row.stage}`);
				const email = /Email (\S+@\S+)/.exec(text)?.[1] ?? "";
				assert.equal(row.email, email, `${row.name} email`);
				const phone = /Phone ([\d()+\- ]{7,})/.exec(text)?.[1]?.trim() ?? "";
				assert.equal(row.phone.replace(/\D/g, ""), phone.replace(/\D/g, ""), `${row.name} phone`);
				for (const value of [row.street, row.city, row.state_province, row.postal_code].filter(Boolean))
					assert.ok(text.includes(value), `${row.name}: the page does not show "${value}"`);
			}
		},
	),
	exportRefused("graceDirector", "/organization/pipeline/export", "Pipeline export"),
	exportRefused("graceMember", "/organization/pipeline/export", "Pipeline export"),
	exportRefused("owner", "/organization/pipeline/export", "Pipeline export"),
	exportRefused("resident", "/organization/pipeline/export", "Pipeline export"),
];

const FORMATS = { pdf: "PDF", docx: "Word", xlsx: "Excel" };

export async function documentScreen(s) {
	const editor = s.main().locator(".ProseMirror").first();
	await editor.waitFor();
	return editor.evaluate((root) => {
		const copy = root.cloneNode(true);
		for (const input of copy.querySelectorAll("input"))
			input.replaceWith(` ${root.querySelector(`[aria-label="${input.getAttribute("aria-label")}"]`)?.value ?? ""} `);
		const host = document.createElement("div");
		host.style.cssText = "position:fixed;left:-99999px;width:800px";
		host.append(copy);
		document.body.append(host);
		const lines = copy.innerText
			.split("\n")
			.map((l) => l.replace(/\s+/g, " ").trim())
			.filter(Boolean);
		const table = [...copy.querySelectorAll('[role="row"]')].flatMap((row) =>
			[...row.children].map((cell) => cell.textContent.replace(/\s+/g, " ").trim()).filter(Boolean),
		);
		const fields = Object.fromEntries(
			[...root.querySelectorAll("[data-ef-key]")].map((f) => [f.getAttribute("data-ef-key"), f.textContent.trim()]),
		);
		host.remove();
		return { lines, table, fields };
	});
}

const holds = (text, line, label) =>
	assert.ok(squash(text).toLowerCase().includes(squash(line).toLowerCase()), `${label} lacks "${line}"`);

export async function churchFormats(s, documentPath) {
	await s.go(documentPath);
	const screen = await documentScreen(s);
	const files = {};
	for (const [format, label] of Object.entries(FORMATS)) {
		const offered = button(s.main(), `Download ${label}`);
		if (!(await offered.count())) continue;
		const file = await download(s, () => offered.click());
		files[format] = { ...file, text: await textOf(format, file.bytes) };
	}
	return { screen, files };
}

const settings = (s) =>
	s.page.getByRole("dialog").filter({ has: s.page.getByRole("heading", { name: "Church profile" }) });

export async function churchName(s) {
	await s.go("/settings/church");
	const box = settings(s).getByRole("textbox", { name: "Church name" });
	await box.waitFor();
	return box.inputValue();
}

export async function renameChurch(s, name) {
	await s.go("/settings/church");
	const box = settings(s).getByRole("textbox", { name: "Church name" });
	await box.fill(name);
	await button(settings(s), "Save").click();
	await settings(s).getByText("No unsaved changes.").waitFor({ timeout: 15_000 });
	assert.equal(await churchName(s), name);
}

const CHURCH_DOC_ROWS = [
	act(
		"owner",
		"Church documents",
		"make a Budget Worksheet and download it as PDF, Word and Excel",
		"each file opens; PDF and Word hold every line the screen shows, Excel every ledger line and the title, all with the church's name merged in; each saved export and the format link give the same content",
		async ({ as, state }) => {
			const s = await (await as("owner")).go("/documents/church");
			await button(s.main(), "New from template").click();
			await s.page.getByRole("button", { name: /^Budget Worksheet / }).click();
			await s.page.waitForURL(/\/documents\/church\/[0-9a-f-]{36}$/);
			state.churchDocument = s.path();
			const { screen, files } = await churchFormats(s, state.churchDocument);
			assert.deepEqual(Object.keys(files), ["pdf", "docx", "xlsx"], "the budget does not offer PDF, Word and Excel");
			const church = await churchName(s);
			assert.equal(screen.fields.church_name, church, "the screen's merge field is not the church's name");
			assert.ok(
				screen.lines.length > 20 && screen.table.length > 20,
				"the document screen shows too little to compare",
			);
			for (const format of ["pdf", "docx"]) for (const line of screen.lines) holds(files[format].text, line, format);
			for (const line of [screen.lines[0], ...screen.table]) holds(files.xlsx.text, line, "xlsx");
			for (const file of Object.values(files)) holds(file.text, `${church} Budget Worksheet`, file.name);
			await s.go(state.churchDocument);
			const saved = await s
				.main()
				.locator('a[href*="/exports/"]')
				.evaluateAll((as) => as.map((a) => ({ href: a.getAttribute("href"), text: a.textContent.trim() })));
			for (const [format, file] of Object.entries(files)) {
				const listed = saved.filter((e) => e.text.includes(FORMATS[format]) || e.href.includes(format));
				const fetched = await Promise.all(saved.map((e) => fetchAs(s, e.href)));
				assert.ok(
					fetched.some((f) => f.status === 200 && sha256(f.body) === sha256(file.bytes)),
					`no saved export gives the downloaded ${format} bytes (${listed.length} listed)`,
				);
				const live = await fetchAs(s, `${state.churchDocument}/file?format=${format}&revision=1`);
				assert.equal(live.status, 200);
				assert.equal(
					await textOf(format, live.body),
					file.text,
					`the ${format} format link differs from the saved export`,
				);
			}
			await s.shot("church-document");
		},
	),
];

export async function storageLinkFrom(s, scope, click) {
	const popups = [];
	const opened = (page) => popups.push(page);
	s.page.context().on("page", opened);
	await click();
	const anchor = scope.getByRole("link", { name: "Open the download" });
	await anchor.waitFor({ timeout: 30_000 });
	const link = await anchor.getAttribute("href");
	const [file] = await Promise.all([s.page.waitForEvent("download", { timeout: 30_000 }), anchor.click()]);
	s.page.context().off("page", opened);
	for (const page of [
		...popups,
		...s.page
			.context()
			.pages()
			.filter((p) => p !== s.page),
	])
		await page.close().catch(() => {});
	return { link, name: file.suggestedFilename() };
}

export async function fetchPlain(url) {
	const response = await fetch(url, { redirect: "manual" });
	return { status: response.status, headers: response.headers, body: Buffer.from(await response.arrayBuffer()) };
}

const SAVED_FILE_ROWS = [
	act(
		"owner",
		"Documents",
		"save a Prayer Letter for the church and download it from Saved for your church",
		"the storage link and the app link give the same PDF, named as the screen lists it, holding each merge-field value the form showed",
		async ({ as, state, app }) => {
			const s = await (await as("owner")).go("/documents");
			await s
				.main()
				.getByRole("button", { name: /^Prayer Letter/ })
				.first()
				.click();
			const form = s.main();
			await form.getByRole("textbox", { name: "Pastor name" }).fill(`Pastor ${RUN}`);
			const values = [
				await form.getByRole("textbox", { name: "Church name" }).inputValue(),
				await form.getByRole("textbox", { name: "Pastor name" }).inputValue(),
			];
			assert.equal(values[0], await churchName(await (await as("admin")).go("/overview")));
			const before = Number(sql(app, "SELECT count(*) FROM generated_document")[0][0]);
			await button(form, "Save for your church").filter({ visible: true }).first().click();
			await s.page.waitForFunction(
				() => document.querySelectorAll('#saved button[aria-label^="Download Prayer Letter"]').length > 0,
			);
			const [[id, downloadName, tenant]] = sql(
				app,
				"SELECT id, download_name, tenant_id FROM generated_document WHERE saved_template_name = 'Prayer Letter' ORDER BY generated_at DESC LIMIT 1",
			);
			assert.equal(Number(sql(app, "SELECT count(*) FROM generated_document")[0][0]), before + 1);
			const entry = s.page.locator("#saved li").filter({ hasText: "Prayer Letter" }).first();
			const listed = squash(await entry.innerText());
			const opened = await storageLinkFrom(s, entry, () =>
				entry.getByRole("button", { name: /^Download Prayer Letter/ }).click(),
			);
			const stored = await fetchPlain(opened.link);
			assert.equal(stored.status, 200);
			const text = await textOf("pdf", stored.body);
			for (const value of values) holds(text, value, "the saved Prayer Letter");
			const viaApp = await fetchAs(s, `/documents/files/${id}`);
			assert.equal(viaApp.status, 303);
			const followed = await fetchPlain(viaApp.headers.location);
			assert.equal(
				sha256(followed.body),
				sha256(stored.body),
				"the app link and the screen's link give different bytes",
			);
			assert.ok(listed.includes("Prayer Letter") && listed.includes("PDF"), `the screen lists "${listed}"`);
			assert.equal(opened.name, downloadName, `the download is named ${opened.name}, not ${downloadName}`);
			state.savedFile = { path: `/documents/files/${id}`, bytes: stored.body, link: opened.link, tenant };
		},
	),
];

export function png(width, height, [r, g, b]) {
	const chunk = (type, data) => {
		const head = Buffer.alloc(8);
		head.writeUInt32BE(data.length);
		head.write(type, 4);
		const crc = Buffer.alloc(4);
		crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type), data])));
		return Buffer.concat([head, data, crc]);
	};
	const header = Buffer.alloc(13);
	header.writeUInt32BE(width);
	header.writeUInt32BE(height, 4);
	header.set([8, 2, 0, 0, 0], 8);
	const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => [r, g, b]).flat())]);
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk("IHDR", header),
		chunk("IDAT", deflateSync(Buffer.concat(Array.from({ length: height }, () => row)))),
		chunk("IEND", Buffer.alloc(0)),
	]);
}

export async function pdf(text) {
	const { PDFDocument, StandardFonts } = await import("../../../packages/domain/node_modules/pdf-lib/cjs/index.js");
	const doc = await PDFDocument.create();
	const page = doc.addPage([300, 200]);
	page.drawText(text, { x: 20, y: 100, size: 12, font: await doc.embedFont(StandardFonts.Helvetica) });
	return Buffer.from(await doc.save({ useObjectStreams: false }));
}

const kb = (bytes) =>
	bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export async function addPhoto(s, name, bytes) {
	await s
		.main()
		.getByRole("button", { name: new RegExp(`^(Add|Change) photo of ${name}$`) })
		.click();
	const [chooser] = await Promise.all([
		s.page.waitForEvent("filechooser"),
		s.page.getByRole("menuitem", { name: /^(Upload a|Replace) photo$/ }).click(),
	]);
	const shown = s.page.waitForResponse(
		(r) => /\/people\/[0-9a-f-]{36}\/photo\/[0-9a-f-]{36}$/.test(new URL(r.url()).pathname) && r.status() === 200,
		{ timeout: 30_000 },
	);
	await chooser.setFiles({ name: "photo.png", mimeType: "image/png", buffer: bytes });
	const response = await shown;
	const img = s
		.main()
		.getByRole("button", { name: `Change photo of ${name}` })
		.locator("img")
		.first();
	await img.waitFor({ timeout: 30_000 });
	const src = new URL(await img.getAttribute("src"), s.page.url()).pathname;
	assert.equal(new URL(response.url()).pathname, src, "the page loaded a different photo than it shows");
	return { path: src, shown: await response.body() };
}

const UPLOAD_ROWS = [
	act(
		"owner",
		"Person photo",
		"add a photo to Mia Hall",
		"the photo route returns the exact image the person screen shows",
		async ({ as, state }) => {
			const s = await (await as("owner")).go("/people");
			await s.main().getByRole("link", { name: "Mia Hall", exact: true }).click();
			await s.page.waitForURL(/\/people\/[0-9a-f-]{36}$/);
			const photo = await addPhoto(s, "Mia Hall", png(64, 64, [parseInt(RUN.slice(-2), 36) % 256, 120, 200]));
			const fetched = await fetchAs(s, photo.path);
			assert.equal(fetched.status, 200);
			assert.equal(sha256(fetched.body), sha256(photo.shown), "the photo route and the screen differ");
			await s.reload();
			const again = await s
				.main()
				.getByRole("button", { name: "Change photo of Mia Hall" })
				.locator("img")
				.first()
				.getAttribute("src");
			assert.equal(new URL(again, s.page.url()).pathname, photo.path, "after a reload the screen shows another photo");
			state.photo = { path: photo.path, bytes: fetched.body };
			await s.shot("person-photo");
		},
	),
	act(
		"owner",
		"Commitment",
		"record Mia Hall's commitment with a signed card PDF and download it",
		"the download is named signed-card.pdf and gives the uploaded bytes, with the kind and size the card shows",
		async ({ as, state }) => {
			const s = await (await as("owner")).go("/people");
			await s.main().getByRole("link", { name: "Mia Hall", exact: true }).click();
			await s.page.waitForURL(/\/people\/[0-9a-f-]{36}$/);
			const bytes = await pdf(`Signed card ${RUN}`);
			await button(s.main(), "Record commitment").click();
			const form = s.page.getByRole("dialog", { name: "Record Mia's commitment" });
			const [chooser] = await Promise.all([
				s.page.waitForEvent("filechooser"),
				form.getByRole("button", { name: "Choose a file for the signed card" }).click(),
			]);
			await chooser.setFiles({ name: `card-${RUN}.pdf`, mimeType: "application/pdf", buffer: bytes });
			await button(form, "Save commitment").click();
			await form.waitFor({ state: "hidden", timeout: 30_000 });
			const link = s
				.main()
				.getByRole("link", { name: /^Download signed card/ })
				.first();
			await link.waitFor({ timeout: 30_000 });
			assert.equal(squash(await link.innerText()), `Download signed card (PDF, ${kb(bytes.length)})`);
			const href = await link.getAttribute("href");
			const file = await download(s, () => link.click());
			assert.equal(file.name, "signed-card.pdf");
			assert.equal(sha256(file.bytes), sha256(bytes), "the signed card downloads other bytes than were uploaded");
			const viaApp = await fetchAs(s, href);
			assert.equal(viaApp.status, 303);
			state.commitment = { path: href, bytes, link: viaApp.headers.location };
		},
	),
];

const exportedText = (file) => file.bytes.toString();

async function editProfile(s, values) {
	await s.main().getByRole("button", { name: "Edit profile" }).click();
	const form = s.page.getByRole("dialog", { name: "Edit profile" });
	for (const [label, value] of Object.entries(values))
		await form.getByRole("textbox", { name: new RegExp(`^${label}( · Optional)?$`) }).fill(value);
	await button(form, "Save changes").click();
	await form.waitFor({ state: "hidden", timeout: 15_000 });
}

async function newBudget(s) {
	await s.go("/documents/church");
	await button(s.main(), "New from template").click();
	await s.page.getByRole("button", { name: /^Budget Worksheet / }).click();
	await s.page.waitForURL(/\/documents\/church\/[0-9a-f-]{36}$/);
	return s.path();
}

const CORRECTION_ROWS = [
	act(
		"owner",
		"Correction",
		"correct an imported person's name and email on their page, then export people again",
		"the new export holds the corrected name and email and never the old ones",
		async (ctx) => {
			const { as, state } = ctx;
			if (!state.imported) await IMPORT_ROWS[0].run(ctx);
			const [person] = state.imported;
			const old = { name: `${person.first_name} ${person.last_name}`, email: person.email };
			const fixed = { first: "Imara", email: `imara.${RUN}@example.test` };
			const s = await as("owner");
			const before = exportedText(await exportPeople(s));
			assert.ok(before.includes(old.email) && before.includes(person.last_name), "the first export lacks the person");
			await s.go(`/people?q=${encodeURIComponent(old.email)}`);
			await s.main().getByRole("link", { name: old.name, exact: true }).click();
			await s.page.waitForURL(/\/people\/[0-9a-f-]{36}$/);
			const name = `${fixed.first} ${person.last_name}`;
			await editProfile(s, { Name: name, "First name": fixed.first, Email: fixed.email });
			await s.main().getByRole("heading", { level: 1, name }).waitFor();
			const after = await exportPeople(s);
			const row = after.rows.find((r) => r.email === fixed.email);
			assert.ok(row, "the new export lacks the corrected email");
			assert.equal(nameOf(row), name, "the new export holds another name than the page shows");
			assert.equal(exportedText(after).includes(old.email), false, "the new export still holds the old email");
			assert.equal(
				after.rows.some((r) => nameOf(r) === old.name),
				false,
				"the new export still holds the old name",
			);
			state.corrected = { name, email: fixed.email };
		},
	),
	act(
		"graceOwner",
		"Correction",
		"correct a pipeline person's name and email, then export the pipeline again",
		"the new export holds the corrected name and email and never the old ones",
		async (ctx) => {
			const { as, state } = ctx;
			if (!state.pipelinePeople) await PIPELINE_ROWS[0].run(ctx);
			const [person] = state.pipelinePeople;
			const s = await as("graceOwner");
			const before = exportedText(await exportPipeline(s));
			assert.ok(before.includes(person.Email), "the first pipeline export lacks the person");
			const screen = await pipelineScreen(s);
			await s.go(screen.find((p) => p.name === person.Name).href);
			const name = `Ayodele Pipeline${RUN}`;
			const email = `ayodele.${RUN}@example.test`;
			await button(s.main(), "Edit").first().click();
			const form = s.page.getByRole("dialog", { name: "Edit details" });
			await form.getByRole("textbox", { name: "Name" }).fill(name);
			await form.getByRole("textbox", { name: /^Email/ }).fill(email);
			await button(form, "Save").click();
			await form.waitFor({ state: "hidden", timeout: 15_000 });
			await s.main().getByRole("heading", { level: 1, name }).waitFor();
			const after = await exportPipeline(s);
			const row = after.people.find((r) => r.email === email);
			assert.ok(row, "the new pipeline export lacks the corrected email");
			assert.equal(row.name, name);
			assert.equal(
				[row.first_name, row.last_name].filter(Boolean).join(" ") || name,
				name,
				"the new pipeline export holds stale name parts",
			);
			const text = exportedText(after);
			assert.equal(text.includes(person.Email), false, "the new pipeline export still holds the old email");
			assert.equal(text.includes(person.Name), false, "the new pipeline export still holds the old name");
		},
	),
	act(
		"owner",
		"Correction",
		"correct the church's name in Settings, then make a Budget Worksheet and download its PDF, Word and Excel",
		"each new file holds the corrected name and never the old one; the name is put back after",
		async (ctx) => {
			const { as, state } = ctx;
			const s = await as("owner");
			const old = await churchName(s);
			const fixed = `Harvest Pointe ${RUN}`;
			const first = await churchFormats(s, await newBudget(s));
			for (const file of Object.values(first.files))
				holds(file.text, `${old} Budget Worksheet`, `before: ${file.name}`);
			await renameChurch(s, fixed);
			try {
				const { screen, files } = await churchFormats(s, await newBudget(s));
				assert.equal(screen.fields.church_name, fixed, "a new document merges the old name");
				assert.deepEqual(Object.keys(files), ["pdf", "docx", "xlsx"]);
				for (const [format, file] of Object.entries(files)) {
					holds(file.text, `${fixed} Budget Worksheet`, `after: ${format}`);
					assert.equal(file.text.includes(old), false, `the new ${format} still holds "${old}"`);
				}
			} finally {
				await renameChurch(s, old);
			}
		},
	),
];

export const FILE_ROWS = [
	...IMPORT_ROWS,
	...["owner", "admin", "member"].map(peopleExportMatches),
	...PIPELINE_ROWS,
	...CHURCH_DOC_ROWS,
	...SAVED_FILE_ROWS,
	...UPLOAD_ROWS,
	...CORRECTION_ROWS,
	...["discovery", "resident", "sending", "graceOwner"].map((role) => exportRefused(role, "/api/people/export")),
];
