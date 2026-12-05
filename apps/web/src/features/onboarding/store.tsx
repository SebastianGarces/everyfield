"use client";

import { createContext, use, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useAddress, writeAddress } from "../../components/location.ts";
import {
	addressStep,
	editDrafts,
	initialState,
	parseStep,
	setView,
	type Drafts,
	type Entry,
	type Hold,
	type Op,
	type State,
	type StepKey,
} from "./model";
import { refreshEntry, runCommand, type Leave, type OnboardingPort } from "./port";

type Store = {
	get(): State;
	subscribe(listener: () => void): () => void;
	set(next: State): void;
};
function createStore(initial: State): Store {
	let state = initial;
	const listeners = new Set<() => void>();
	return {
		get: () => state,
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		set(next) {
			state = next;
			for (const listener of listeners) listener();
		},
	};
}

export type Actions = {
	go(view: StepKey): void;
	edit(patch: Partial<Drafts>): void;
	run(op: Op, input: unknown): Promise<Hold | "ok" | "refused">;
	refresh(): Promise<void>;
};
const Context = createContext<{ store: Store; start: StepKey; actions: Actions } | null>(null);

const STEP_PARAM = "step";

function stepHref(state: State): string | null {
	const url = new URL(window.location.href);
	const step = addressStep(state);
	const start = state.entry.kind === "discovery" ? url.searchParams.get("start") : null;
	if (url.searchParams.get(STEP_PARAM) === step && url.searchParams.get("start") === start) return null;
	if (start === null) url.searchParams.delete("start");
	if (step) url.searchParams.set(STEP_PARAM, step);
	else url.searchParams.delete(STEP_PARAM);
	return url.pathname + url.search + url.hash;
}

function atStep(state: State, requested: StepKey): State {
	const moved = setView(state, requested);
	return moved.view === state.view ? state : moved;
}

export function OnboardingProvider({
	port,
	entry,
	step,
	leave,
	children,
}: {
	port: OnboardingPort;
	entry: Entry;
	step: StepKey | null;
	leave: Leave;
	children: ReactNode;
}) {
	const [{ store, start }] = useState(() => {
		const initial = initialState(entry, step);
		return { store: createStore(initial), start: initial.view };
	});

	const actions = useMemo<Actions>(() => {
		const cell = {
			get: () => {
				const shown = atStep(
					store.get(),
					parseStep(new URL(window.location.href).searchParams.get(STEP_PARAM)) ?? start,
				);
				if (shown !== store.get()) store.set(shown);
				return shown;
			},
			set: store.set,
		};
		const write = (replace: boolean) => {
			const href = stepHref(store.get());
			if (href) writeAddress(href, { replace });
		};
		return {
			go(view) {
				store.set(setView(cell.get(), view));
				write(false);
			},
			edit(patch) {
				store.set(editDrafts(cell.get(), patch));
			},
			async run(op, input) {
				const result = await runCommand(port, cell, op, input, () => crypto.randomUUID(), leave);
				if (result === "ok" || result === "refused") write(true);
				return result;
			},
			refresh: () => refreshEntry(port, cell, leave),
		};
	}, [port, leave, store, start]);

	const value = useMemo(() => ({ store, start, actions }), [store, start, actions]);
	return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useOnboarding(): { state: State; actions: Actions } {
	const context = use(Context);
	if (!context) throw new Error("useOnboarding needs an OnboardingProvider");
	const stored = useSyncExternalStore(context.store.subscribe, context.store.get, context.store.get);
	const requested = parseStep(useAddress().params.get(STEP_PARAM)) ?? context.start;
	const state = useMemo(() => atStep(stored, requested), [stored, requested]);
	return { state, actions: context.actions };
}
