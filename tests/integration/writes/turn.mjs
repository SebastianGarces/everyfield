import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, watch, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { duration } from "./failures.mjs";

export const CENSUS_TURNS = 2;
const POLL = 10_000;

export function censusTurnsFolder(home = homedir()) {
	return join(home, ".everyfield", "census-turns");
}

export function processStart(pid) {
	try {
		return execFileSync("ps", ["-o", "lstart=", "-p", String(pid)], { encoding: "utf8" }).trim();
	} catch {
		return "";
	}
}

const holderAlive = (ticket) => processStart(ticket.pid) === ticket.started;

function nextChange(folder, ms) {
	return new Promise((resolve) => {
		const stop = new AbortController();
		const done = () => {
			stop.abort();
			resolve();
		};
		watch(folder, { signal: stop.signal }, done);
		AbortSignal.timeout(ms).addEventListener("abort", done, { once: true });
	});
}

export async function takeTurn({
	folder = censusTurnsFolder(),
	cap = CENSUS_TURNS,
	deadline = Infinity,
	self = { pid: process.pid, started: processStart(process.pid), cwd: process.cwd() },
	alive = holderAlive,
	pause = nextChange,
	now = Date.now,
	log = console.log,
}) {
	mkdirSync(folder, { recursive: true });
	const asked = now();
	const name = `${String(asked).padStart(15, "0")}-${self.pid}.json`;
	const mine = join(folder, name);
	writeFileSync(mine + ".tmp", JSON.stringify(self) + "\n");
	renameSync(mine + ".tmp", mine);
	const release = () => rmSync(mine, { force: true });
	let ahead;
	try {
		for (;;) {
			const live = liveTickets(folder, alive);
			const place = live.findIndex((ticket) => ticket.name === name);
			if (place < 0) throw Error(`Census turn: this run's ticket ${mine} disappeared`);
			if (place < cap) {
				const waited = now() - asked;
				if (ahead) log(`Census turn: started after ${duration(waited)} of waiting`);
				return { waited, release };
			}
			if (!ahead) {
				ahead = live.slice(0, place);
				log(waitingNotice({ folder, cap, ahead }));
			}
			const left = deadline - now();
			if (left <= 0) throw Error(turnTimeout({ folder, cap, waited: now() - asked, ahead }));
			await pause(folder, Math.min(POLL, left));
		}
	} catch (error) {
		release();
		throw error;
	}
}

function liveTickets(folder, alive) {
	const tickets = [];
	for (const name of readdirSync(folder)
		.filter((name) => name.endsWith(".json"))
		.sort()) {
		const ticket = readTicket(join(folder, name));
		if (ticket === undefined) continue;
		if (ticket && alive(ticket)) tickets.push({ ...ticket, name });
		else rmSync(join(folder, name), { force: true });
	}
	return tickets;
}

function readTicket(file) {
	try {
		return JSON.parse(readFileSync(file, "utf8"));
	} catch (error) {
		if (error.code === "ENOENT") return undefined;
		if (error instanceof SyntaxError) return null;
		throw error;
	}
}

const holders = (tickets) => tickets.map((ticket) => `\n  pid ${ticket.pid} in ${ticket.cwd}`).join("");

function waitingNotice({ folder, cap, ahead }) {
	const active = Math.min(cap, ahead.length);
	return `Census turn: waiting; ${active} census runs are active (limit ${cap} on this machine) and ${ahead.length} are ahead of this one in ${folder}:${holders(ahead)}`;
}

function turnTimeout({ folder, cap, waited, ahead }) {
	return [
		`Census timed out waiting ${duration(waited)} for a census turn before evf's check timeout: a timeout under load, not a statement budget failure`,
		`All ${cap} census turns in ${folder} stayed busy; runs ahead of this one:${holders(ahead)}`,
	].join("\n");
}
