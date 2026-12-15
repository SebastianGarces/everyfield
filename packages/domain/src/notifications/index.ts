import type { Database } from "@everyfield/db/client";
import { runLockedWrite } from "./core.ts";
import { RequestActor, type WriteTx } from "../access/session.ts";
import {
	cancelTaskReminders,
	publishWikiUpstream,
	readAssociationAudience,
	readAssociationReceipt,
	readMeetingAudience,
} from "./audience.ts";
import { readOversightDigest, readPlanterDigest } from "./digest.ts";
import {
	markAllVisibleRead,
	markAllVisibleReadCommand,
	markRead,
	markSelectedRead,
	markSelectedReadCommand,
	readFeed,
	readFeedPage,
	readUnreadCount,
} from "./feed.ts";
import { emailOptOut, type OptOutKeyRing } from "./opt-out.ts";
import {
	getPreferences,
	setDigestCadence,
	setOversightDigestCadence,
	setOversightDigestCadenceCommand,
	setDigestCadenceCommand,
	setPreference,
	setPreferences,
	setPreferencesCommand,
} from "./preferences.ts";

export type NotificationConfig = { optOutKey?: Buffer; optOutKeys?: OptOutKeyRing; now?: () => Date };

function optOutRing(config: NotificationConfig): OptOutKeyRing {
	const ring = config.optOutKeys ?? (config.optOutKey ? { current: config.optOutKey, previous: [] } : null);
	if (!ring || ring.current.length !== 32 || (ring.previous ?? []).some((key) => key.length !== 32))
		throw new Error("opt_out_key");
	return ring;
}

export function createNotificationProducer(config: NotificationConfig) {
	const keys = optOutRing(config);
	const now = () => config.now?.() ?? new Date();
	return {
		readFeed: (database: Database, authority: RequestActor, raw: unknown) => readFeed(database, authority, raw, now),
		readFeedPage: (database: Database, authority: RequestActor, raw: unknown) =>
			readFeedPage(database, authority, raw, now),
		readUnreadCount,
		getPreferences,
		describeEmailOptOut: (database: Database, raw: unknown) => emailOptOut(database, keys, now, raw, "describe"),
		readOversightDigest,
		readPlanterDigest: (database: Database, authority: RequestActor, raw: unknown) =>
			readPlanterDigest(database, authority, raw, now),
		readAssociationReceipt,
		readAssociationAudience,
		readMeetingAudience,
		setPreference,
		setPreferences,
		setDigestCadence,
		setOversightDigestCadence,
		markRead,
		markAllVisibleRead,
		markSelectedRead,
		applyEmailOptOut: (database: Database, raw: unknown) => emailOptOut(database, keys, now, raw, "disable"),
		undoEmailOptOut: (database: Database, raw: unknown) => emailOptOut(database, keys, now, raw, "undo"),
		cancelTaskReminders,
		publishWikiUpstream,
	};
}

export { issueEmailOptOutToken, issueMailOptOutToken, parseKeyRing, type OptOutKeyRing } from "./opt-out.ts";
export {
	compileOversightDigest,
	compilePlanterDigest,
	digestRecipientLive,
	nextDigestInstant,
	OVERSIGHT_SLOT,
	owedPeriod,
	previewOversightDigest,
	previewPlanterDigest,
	renderOversightDigest,
	digestRange,
	renderPlanterDigest,
} from "./digest.ts";

export const lockedNotificationWrites = {
	markSelectedRead: (tx: WriteTx, raw: unknown) => runLockedWrite(tx, raw, markSelectedReadCommand),
	markAllVisibleRead: (tx: WriteTx, raw: unknown) => runLockedWrite(tx, raw, markAllVisibleReadCommand),
	setPreferences: (tx: WriteTx, raw: unknown) => runLockedWrite(tx, raw, setPreferencesCommand),
	setDigestCadence: (tx: WriteTx, raw: unknown) => runLockedWrite(tx, raw, setDigestCadenceCommand),
	setOversightDigestCadence: (tx: WriteTx, raw: unknown) => runLockedWrite(tx, raw, setOversightDigestCadenceCommand),
};
export { readFeedPage } from "./feed.ts";
export { getPreferences } from "./preferences.ts";
export { noticeVisible, selfSql } from "./core.ts";
export { accountZone } from "./zone.ts";
export { phoneEnabled, setPhone, deliverPhones, phoneTask, type PhoneSender } from "./phone.ts";
