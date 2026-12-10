import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRef, PDFString } from "pdf-lib";

const KNOWN: Record<string, string> = {
	full_name: "Full name",
	contact: "Email address or phone number",
	email: "Email address",
	phone: "Phone number",
	signature: "Signature: sign here",
	signed_date: "Date signed",
	commit_grow: "Check to commit to GROW",
	commit_pray: "Check to commit to PRAY",
	commit_give: "Check to commit to GIVE",
	involve_updates: "Check to receive news about the church plant",
	involve_group: "Check to be invited to a weekly group",
	involve_serve: "Check to serve on a launch team",
	involve_pray: "Check to join the prayer list",
	meeting_date: "Meeting date",
	meeting_number: "Meeting number",
	launch_date: "Launch Sunday date",
	meeting_time: "Meeting time",
	meeting_place: "Meeting place",
	facilitator: "Facilitator",
	pastor_name: "Pastor name",
};
const INDEXED: Record<string, string> = {
	present: "Check if present: attendee",
	done: "Check when done: action",
	lead: "Lead for segment",
	time: "Start time for segment",
	action: "Action",
	owner: "Owner of action",
	due: "Due date of action",
};
function tooltipFor(name: string) {
	const known = KNOWN[name];
	if (known) return known;
	const adopt = /^adopt_(\d+)_(name|role|signature|date)$/.exec(name);
	if (adopt)
		return `Board member ${adopt[1]}: ${{ name: "name", role: "role", signature: "sign here", date: "date signed" }[adopt[2] as "name"]}`;
	const row = /^(.+)_(\d+)_(\w+)$/.exec(name);
	if (row) {
		const [, group = "", index, part = ""] = row;
		return `${title(group)} ${index}: ${title(part).toLowerCase()}`;
	}
	const n = /^(.+)_(\d+)$/.exec(name);
	if (n) {
		const [, group = "", index] = n;
		return `${INDEXED[group] ?? title(group)} ${index}`;
	}
	return title(name);
}
const title = (s: string) => s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

const unsuffixed = (name: string) => name.replace(/_t\d+$/, "");

const isSignature = (name: string) => name === "signature" || name.endsWith("_signature");

export async function finishForm(pdf: Uint8Array, bodyFont: string) {
	const doc = await PDFDocument.load(pdf, { updateMetadata: false });
	const form = doc.getForm();
	const fields: { name: string; type: "Sig" | "Tx" | "Btn"; tooltip: string }[] = [];
	for (const field of form.getFields()) {
		const name = field.getName();
		const base = unsuffixed(name);
		const tooltip = tooltipFor(base);
		const dict = field.acroField.dict;
		dict.set(PDFName.of("TU"), PDFString.of(tooltip));
		const sig = isSignature(base);
		if (sig) {
			dict.set(PDFName.of("FT"), PDFName.of("Sig"));
			for (const key of ["DA", "Ff", "Q", "V"]) dict.delete(PDFName.of(key));
			for (const widget of field.acroField.getWidgets()) widget.dict.delete(PDFName.of("DA"));
		}
		fields.push({ name, type: sig ? "Sig" : field.constructor.name === "PDFCheckBox" ? "Btn" : "Tx", tooltip });
	}
	linkWidgetsToForms(doc);
	const acro = doc.catalog.lookup(PDFName.of("AcroForm"));
	if (acro instanceof PDFDict) {
		const font = embeddedFont(doc, bodyFont);
		if (font) {
			const fonts = doc.context.obj({ Helv: font });
			acro.set(PDFName.of("DR"), doc.context.obj({ Font: fonts }));
		}
		if (fields.some((f) => f.type === "Sig")) acro.set(PDFName.of("SigFlags"), doc.context.obj(1));
	}
	return {
		bytes: await doc.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false }),
		fields,
	};
}

function embeddedFont(doc: PDFDocument, family: string): PDFRef | null {
	const stem = family.replaceAll(" ", "");
	for (const page of doc.getPages()) {
		const resources = page.node.Resources();
		const fonts = resources?.lookup(PDFName.of("Font"));
		if (!(fonts instanceof PDFDict)) continue;
		for (const [, value] of fonts.entries()) {
			if (!(value instanceof PDFRef)) continue;
			const font = doc.context.lookup(value);
			const base = font instanceof PDFDict ? font.get(PDFName.of("BaseFont")) : undefined;
			if (base instanceof PDFName && base.decodeText().includes(stem)) return value;
		}
	}
	return null;
}

function linkWidgetsToForms(doc: PDFDocument) {
	const root = doc.catalog.lookup(PDFName.of("StructTreeRoot"));
	if (!(root instanceof PDFDict)) return;
	const forms: { ref: PDFRef; dict: PDFDict }[] = [];
	const walk = (node: unknown) => {
		if (node instanceof PDFRef) {
			const target = doc.context.lookup(node);
			if (target instanceof PDFDict && target.get(PDFName.of("S")) === PDFName.of("Form"))
				forms.push({ ref: node, dict: target });
			else walk(target);
		} else if (node instanceof PDFDict) walk(node.get(PDFName.of("K")));
		else if (node instanceof PDFArray) for (const child of node.asArray()) walk(child);
	};
	walk(root.get(PDFName.of("K")));
	const widgets: { ref: PDFRef; page: PDFRef; dict: PDFDict }[] = [];
	for (const page of doc.getPages()) {
		const annots = page.node.Annots();
		if (!annots) continue;
		for (const ref of annots.asArray()) {
			const dict = doc.context.lookup(ref);
			if (dict instanceof PDFDict && dict.get(PDFName.of("Subtype")) === PDFName.of("Widget")) {
				widgets.push({ ref: ref as PDFRef, page: page.ref, dict });
			}
		}
	}
	const tree = root.lookup(PDFName.of("ParentTree"));
	const nums = tree instanceof PDFDict ? tree.lookup(PDFName.of("Nums")) : undefined;
	if (forms.length === 0 || forms.length !== widgets.length || !(nums instanceof PDFArray)) return;
	let key = 0;
	for (let i = 0; i < nums.size(); i += 2) key = Math.max(key, (nums.lookup(i, PDFNumber) as PDFNumber).asNumber() + 1);
	forms.forEach((form, i) => {
		const widget = widgets[i];
		if (!widget) throw new Error("a form field has no widget");
		const objr = doc.context.obj({ Type: "OBJR", Obj: widget.ref, Pg: widget.page });
		form.dict.set(PDFName.of("K"), doc.context.obj([objr]));
		widget.dict.set(PDFName.of("StructParent"), PDFNumber.of(key));
		nums.push(PDFNumber.of(key));
		nums.push(form.ref);
		key += 1;
	});
}
