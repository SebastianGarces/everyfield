import type { BrandKitData, DocumentClass } from "@everyfield/contracts/branding";
import type { Database } from "@everyfield/db/client";
import type { PrivateStorage } from "@everyfield/db/schema";
import "server-only";
import type { RequestActor } from "../access/session.ts";
import { readBrandAsset } from "../branding/files.ts";
import { resolveDocumentTheme } from "../branding/theme.ts";
import type { DocBrand } from "@everyfield/contracts/documents";
import { textOn } from "./contrast.ts";
import {
	makePalette,
	NEUTRAL_THEME,
	type Letterhead,
	type RenderClass,
	type RenderTheme,
	type ThemeImage,
} from "./theme.ts";

export type ExportTheme = {
	render: RenderTheme;
	fonts: { heading: string; body: string };
	kind: "church" | "everyfield-neutral";
	primary: string | null;
};

export const NEUTRAL_EXPORT_THEME: ExportTheme = {
	render: NEUTRAL_THEME,
	fonts: { heading: "DM Serif Display", body: "DM Sans" },
	kind: "everyfield-neutral",
	primary: null,
};

function imageAspect(bytes: Uint8Array): number | null {
	const b = Buffer.from(bytes);
	if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) {
		const w = b.readUInt32BE(16);
		const h = b.readUInt32BE(20);
		return w > 0 && h > 0 ? w / h : null;
	}
	if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
		let at = 2;
		while (at + 9 < b.length) {
			if (b[at] !== 0xff) return null;
			const marker = b[at + 1] ?? 0;
			if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
				const h = b.readUInt16BE(at + 5);
				const w = b.readUInt16BE(at + 7);
				return w > 0 && h > 0 ? w / h : null;
			}
			at += 2 + b.readUInt16BE(at + 2);
		}
	}
	return null;
}

export type ImageSource = "logo" | "mark" | "photo";
const KIT_SLOT = { logo: "full_logo", mark: "mark", photo: "cover_photo" } as const;

export function documentBrand(kit: BrandKitData | null, useChurchBranding: boolean): DocBrand {
	const themed = useChurchBranding && kit !== null && kit.primaryColor !== null;
	const render: RenderTheme = themed
		? { name: "church", primary: kit.primaryColor as string, accent: kit.accentColor ?? (kit.primaryColor as string) }
		: NEUTRAL_THEME;
	const p = makePalette(render);
	const asset = (source: ImageSource) => (themed ? (kit.assets[KIT_SLOT[source]] ?? null) : null);
	return {
		palette: {
			ink: p.ink,
			mutedText: p.mutedText,
			muted: p.muted,
			border: p.border,
			primary: p.primary,
			accent: p.accent,
			accentLine: p.accentLine,
			primaryText: p.primaryText,
			on: {
				ink: textOn(p.ink, p.ink),
				"muted-text": textOn(p.mutedText, p.ink),
				primary: p.onPrimary,
				accent: p.onAccent,
				muted: p.ink,
				border: textOn(p.border, p.ink),
			},
			themed,
		},
		assets: { logo: asset("logo"), mark: asset("mark"), photo: asset("photo") },
	};
}

export async function exportTheme(
	db: Database,
	storage: PrivateStorage | null,
	authority: RequestActor,
	church: { name: string; kit: BrandKitData | null },
	documentClass: RenderClass,
	useChurchBranding: boolean,
	images: ReadonlySet<ImageSource>,
): Promise<ExportTheme> {
	const theme = resolveDocumentTheme(church, documentClass as DocumentClass, { useChurchBranding });
	const kit = church.kit;
	if (theme.kind !== "church" || !kit || !theme.colors.primary) return NEUTRAL_EXPORT_THEME;
	const own: NonNullable<RenderTheme["images"]> = {};
	const read = new Map<string, Omit<ThemeImage, "alt"> | null>();
	for (const source of images) {
		const asset = kit.assets[KIT_SLOT[source]];
		if (!asset || !storage) continue;
		if (!read.has(asset.fileId)) {
			const r = await readBrandAsset(db, storage, authority, asset.fileId, "theme");
			const aspect = r.status === "ok" ? imageAspect(r.value.bytes) : null;
			read.set(
				asset.fileId,
				r.status === "ok" && aspect ? { bytes: r.value.bytes, mediaType: r.value.mediaType, aspect } : null,
			);
		}
		const image = read.get(asset.fileId);
		if (image) own[source] = { ...image, alt: asset.alt };
	}
	return {
		kind: "church",
		primary: theme.colors.primary,
		fonts: { heading: theme.fonts.heading, body: theme.fonts.body },
		render: {
			name: "church",
			primary: theme.colors.primary,
			accent: theme.colors.accent ?? theme.colors.primary,
			headingFont: kit.headingFont,
			bodyFont: kit.bodyFont,
			images: own,
		},
	};
}

export async function templateTheme(
	db: Database,
	storage: PrivateStorage | null,
	authority: RequestActor,
	church: { name: string; kit: BrandKitData | null },
	documentClass: RenderClass,
): Promise<RenderTheme> {
	const outward = documentClass === "outward-facing";
	const images = new Set<ImageSource>(outward ? ["logo", "photo"] : ["logo"]);
	const theme = await exportTheme(db, storage, authority, church, documentClass, true, images);
	const kit = church.kit;
	if (theme.kind !== "church" || !kit) return theme.render;
	const { images: own, ...colors } = theme.render;
	const letterhead = Object.fromEntries(
		Object.entries({
			legalName: kit.legalName,
			address: kit.address,
			ein: kit.ein,
			phone: kit.phone,
			email: kit.email,
			web: kit.website?.replace(/^https?:\/\//, "").replace(/\/$/, ""),
		}).filter(([, value]) => value),
	) as Letterhead;
	return {
		...colors,
		...(own?.logo ? { logo: own.logo } : {}),
		...(outward && own?.photo ? { photo: own.photo } : {}),
		...(outward && kit.tagline ? { tagline: kit.tagline } : {}),
		...(Object.keys(letterhead).length ? { letterhead } : {}),
	};
}
