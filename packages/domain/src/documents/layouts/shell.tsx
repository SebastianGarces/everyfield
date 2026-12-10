import type { ReactNode } from "react";
import { Document } from "@formepdf/react";
import { documentFonts } from "../fonts.ts";
import { SIZE } from "../theme.ts";
import type { Ctx } from "./blocks.tsx";

export const LETTER = { width: 612, height: 792 } as const;
export const CARD = { width: 306, height: 396 } as const;
export const LETTER_MARGIN = { top: 40, right: 40, bottom: 56, left: 40 } as const;
export const CARD_MARGIN = 14;

export function Doc(ctx: Ctx, title: string, subject: string, pages: ReactNode) {
	return (
		<Document
			title={title}
			subject={subject}
			author={ctx.church || undefined}
			creator="Everyfield"
			lang="en-US"
			tagged
			pdfUa
			fonts={documentFonts(ctx.fonts)}
			style={{ fontFamily: ctx.fonts.body, fontSize: SIZE.base, color: ctx.p.ink }}
		>
			{pages}
		</Document>
	);
}
