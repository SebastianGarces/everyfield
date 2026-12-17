// From a stopped worktree: bin/dev browser run -- node tools/qa/run-connections.ts
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const roles = {
	ML: ["Member team lead", "member2", "endedResident"],
	MB: ["Member", "member", "signup"],
	OM: ["Org staff Member", "graceStaff", "graceStaff"],
	RD: ["Residency director", "graceDirector", "graceDirector"],
	DS: ["Discovery planter", "discovery", "discovery"],
	RS: ["Linked resident", "resident", "resident"],
	XT: ["Other church Owner", "owner", "eastOwner"],
	SO: ["Signed out", "none", "none"],
	TR: ["Feedback triager", "triage", "triage"],
} as const;
type Role = keyof typeof roles;
const rows = ["01", "02", "03", "04"] as const;
type Row = (typeof rows)[number];
type Check = (id: string, row: Row, role: Role) => string;
export function report(check: Check) {
	const lines = [];
	for (const row of rows) {
		for (const role of Object.keys(roles) as Role[]) {
			if (row === "04" && (role === "OM" || role === "RD")) continue;
			const id = "CONN." + row + "." + role;
			let result;
			try {
				result = "PASS " + check(id, row, role);
			} catch (e) {
				result = "FAIL " + (e instanceof assert.AssertionError ? e.message.split("\n")[0] : "QA app check failed");
			}
			lines.push([id, roles[role][0], result].join(" | "));
		}
	}
	return lines;
}
function app(...args: string[]) {
	return execFileSync("bin/app", args, {
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
		timeout: 180000,
		env: { ...process.env, QA_CONNECTION_GRID: "1" },
	});
}
function page(persona: string) {
	const login = app("login", persona, "--goto", "/settings/sharing");
	assert(
		login.includes(persona === "none" ? "signed out → /signin" : "signed in " + persona + " → /settings/sharing"),
		"unexpected login or destination for " + persona,
	);
	const view: { text: string; buttons: string[] } = JSON.parse(
		app(
			"raw",
			"--",
			"eval",
			`({
text: (document.querySelector("main") ?? document.body).innerText,
buttons: Array.from(document.querySelectorAll("button:enabled"), b=>b.getAttribute("aria-label")||b.innerText)
})`,
		),
	);
	assert(
		view.text.includes(
			persona === "none" ? "Sign in to continue." : persona === "triage" ? "This page is not available" : "History",
		),
		"missing page content for " + persona,
	);
	return view;
}
function owners() {
	return ["owner", "eastOwner"].map((persona, i) => {
		const view = page(persona);
		assert(
			view.text.includes("Pending partner " + (i ? "East" : "West")) &&
				view.buttons.includes("Connect") &&
				view.buttons.some((b) => b.startsWith("Leave ")),
			"owner controls or fixture missing",
		);
		return view.text;
	});
}
function run() {
	const output = app("up", "--mode", "prod");
	assert(
		output.startsWith("CONN_RESULT ") && output.includes("QA seed"),
		"start with bin/app down for a fresh QA seed",
	);
	const outcomes = new Map<string, { result: string; passed: boolean }>();
	for (const line of output.split("\n")) {
		if (!line.startsWith("CONN_RESULT ")) continue;
		const { id, direction, result, passed } = JSON.parse(line.slice("CONN_RESULT ".length));
		const key = id + direction;
		assert(!outcomes.has(key), "duplicate result " + key);
		outcomes.set(key, { result, passed });
	}
	const cache = new Map<string, ReturnType<typeof page>>();
	return report((id, row, role) => {
		if (role === "SO") {
			const before = owners();
			const view = page("none");
			assert(
				!view.buttons.some((b) => /^(Connect|Leave |Accept and connect|End connection)/.test(b)) &&
					!/Pending partner|Connected with|Harvest Point/.test(view.text),
				"private plant data while signed out",
			);
			assert.deepEqual(owners(), before, "owner state changed while signed out");
			return "sign-in required, both Owners unchanged";
		}
		let message = "";
		for (const [i, direction] of ["west", "east"].entries()) {
			const persona = roles[role][i + 1]!;
			const result = outcomes.get(id + direction);
			assert(result?.passed, direction + " " + (result?.result ?? "missing operation result"));
			message = result.result;
			const view = cache.get(persona) ?? page(persona);
			cache.set(persona, view);
			const local = role === "ML" || role === "MB" || role === "XT";
			if (local)
				assert(view.text.includes("Pending partner " + (i ? "East" : "West")), "missing own records " + persona);
			else assert(!view.text.includes("Pending partner"), "private request visible " + persona);
			assert(!view.text.includes("Pending partner " + (i ? "West" : "East")), "other plant visible " + persona);
			// A Discovery account and another Owner can manage their own connections.
			const ownNetwork = i ? "East Network (QA)" : "Harvest Network (QA)";
			if (local) assert(view.text.includes("Connected with " + ownNetwork), "own history missing " + persona);
			for (const network of ["East Network (QA)", "Harvest Network (QA)"]) {
				if (local && network === ownNetwork) continue;
				assert(
					!view.text.includes("Connected with " + network) && !view.buttons.some((b) => b.includes(network)),
					"foreign history or control for " + persona,
				);
			}
			if (row === "01" && !local)
				assert(
					!view.text.includes("Harvest Point") || role === "RD" || role === "OM",
					"plant selection visible " + persona,
				);
			if (row === "02") assert(!view.buttons.includes("Accept and connect"), "accept enabled " + persona);
			if (role === "ML" || role === "MB" || role === "OM" || role === "RD" || role === "TR") {
				if (row === "01") assert(!view.buttons.includes("Connect"), "connect enabled " + persona);
				if (row === "03")
					assert(!view.buttons.some((b) => /^(Leave |End connection)/.test(b)), "end enabled " + persona);
			}
		}
		return "West and East refused, controls restricted, both Owners unchanged, private history hidden | " + message;
	});
}
if (import.meta.main) {
	let lines;
	try {
		lines = run();
	} catch (e) {
		lines = report(() => {
			throw e;
		});
	} finally {
		app("close");
	}
	console.log(lines.join("\n"));
	if (lines.some((line) => line.includes(" | FAIL "))) process.exitCode = 1;
}
