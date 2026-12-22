import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { BookOpen02Icon } from "@hugeicons/core-free-icons";
import {
	Dialog,
	DialogTrigger,
	DialogContent,
	DialogHeader,
	DialogBody,
	DialogFooter,
	Sheet,
	ConfirmDialog,
} from "@everyfield/ui/controls";
import { Icon } from "@everyfield/ui/foundations";

const root = createRoot(document.body);
window.show = (name, icon, details) => flushSync(() => root.render(example(name, icon, details)));
function example(name, icon, details) {
	const trigger = <button id="open">Open</button>;
	const leading = icon ? <Icon icon={BookOpen02Icon} /> : null;
	const common = { title: "Article", description: "Check the details", trigger };
	const footer = <button>Save</button>;
	if (["standard", "companion", "side"].includes(name)) {
		return (
			<Sheet
				{...common}
				layout={name === "companion" ? name : undefined}
				modal={name === "standard"}
				leading={leading}
				footer={footer}
			>
				Body
			</Sheet>
		);
	} else if (["plain", "review", "consequences"].includes(name)) {
		return (
			<ConfirmDialog
				{...common}
				layout={name === "plain" ? undefined : name}
				title={<>{icon ? <span className="inline-flex">{leading}</span> : null}Article</>}
				review={details === "review" ? "Review details" : null}
				consequences={details === "consequences" ? ["Change"] : []}
				confirmLabel="Save"
				onConfirm={() => {}}
			/>
		);
	} else {
		return (
			<Dialog drawer={name === "drawer"}>
				<DialogTrigger asChild>{trigger}</DialogTrigger>
				<DialogContent size={name === "drawer" ? undefined : name}>
					<DialogHeader
						title={common.title}
						description={common.description}
						icon={icon ? BookOpen02Icon : undefined}
					/>
					<DialogBody>Body</DialogBody>
					<DialogFooter>{footer}</DialogFooter>
				</DialogContent>
			</Dialog>
		);
	}
}
