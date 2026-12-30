import { extendTailwindMerge } from "tailwind-merge";

const merge = extendTailwindMerge({
	override: {
		conflictingClassGroups: { "font-size": [] },
	},
	extend: {
		theme: {
			text: [
				"display-lg",
				"display-md",
				"display-sm",
				"title-lg",
				"title-md",
				"title-sm",
				"nav",
				"mk-about-closing",
				"mk-about-heading",
				"mk-about-hero",
				"mk-about-initial",
				"mk-about-lead",
				"mk-about-letter",
				"mk-about-number",
				"mk-about-number-sm",
				"mk-about-title",
				"mk-display-xl",
				"mk-h1",
				"mk-h2",
				"mk-h3",
				"mk-hero",
				"mk-lead",
				"mk-lead-sm",
				"mk-pic-2xs",
				"mk-pic-xs",
			],
			shadow: [
				"card",
				"nav",
				"nav-active",
				"pill",
				"pop",
				"modal",
				"raised",
				"control",
				"control-focus",
				"control-invalid",
				"choice",
				"switch",
				"thumb",
				"badge",
				"brand",
				"card-inset",
				"edge",
				"edge-inset",
				(value: string) => value.startsWith("mk-"),
			],
			radius: ["card", "frame", "media", "check", "pill", "nav", "nav-item"],
			container: ["content", "content-wide", "mk"],
			spacing: ["topbar", "page", "section", "section-photo"],
			ease: ["slide", "mk", "mk-out"],
			animate: ["mk-caret", "mk-ov-rise", "mk-shimmer", "mk-tab-fill", "mk-tab-fill-picked", "mk-tab-in"],
			font: ["body", "display", "sans", "title"],
		},
	},
});

export function cn(...parts: (string | false | null | undefined)[]): string {
	return merge(...parts);
}
