import "../runs-in/domain.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ratio } from "../../../packages/domain/src/branding/color.ts";

test("INV-contrast: product text and control edges stay legible on every neutral surface", () => {
	const css = ["design/handoff/tokens.css", "packages/ui/src/foundations/product.css"]
		.map((path) => readFileSync(new URL("../../../" + path, import.meta.url), "utf8"))
		.join("\n")
		.replace(/\/\*[\s\S]*?\*\//g, "");
	for (const theme of ["light", "dark"]) {
		const colors = new Map<string, string>();
		for (const [, selector, block] of css.matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
			if (selector?.includes('data-theme="dark"') !== (theme === "dark")) continue;
			for (const [, name, color] of block!.matchAll(/--ef-([\w-]+):\s*(#[\da-f]{6});/gi)) {
				colors.set(name!, color!);
			}
		}
		for (const surface of ["canvas", "frame", "surface", "surface-2", "surface-3", "surface-raised"]) {
			for (const role of ["text", "text-2", "text-3", "edge"]) {
				const contrast = ratio(colors.get(role)!, colors.get(surface)!);
				assert.ok(contrast >= (role === "edge" ? 3 : 4.5), `${theme} ${role} on ${surface}: ${contrast}`);
			}
		}
	}
});
