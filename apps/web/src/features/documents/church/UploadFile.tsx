"use client";

import { CHURCH_UPLOAD_ACCEPTS, CHURCH_UPLOAD_TYPES } from "@everyfield/contracts/documents";
import {
	Button,
	Dialog,
	DialogBody,
	DialogClose,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTrigger,
	Field,
	InlineAlert,
	Input,
	toast,
} from "@everyfield/ui/controls";
import { Upload01Icon } from "@hugeicons/core-free-icons";
import { useRef, useState } from "react";
import { FilePicker } from "../../../components/FilePicker.tsx";
import { chosenFile, fileProblem, suggestedName, uploadFile, type ChosenFile, type UploadStep } from "./upload.ts";

const ACCEPT = Object.values(CHURCH_UPLOAD_TYPES)
	.flatMap((type) => type.endings.map((ending) => `.${ending}`))
	.join(",");

type Form = { chosen: ChosenFile | null; name: string; badFile: string | null; failed: string | null };
const BLANK: Form = { chosen: null, name: "", badFile: null, failed: null };

export function UploadFileButton() {
	const [open, setOpen] = useState(false);
	const [form, setForm] = useState(BLANK);
	const [step, setStep] = useState<UploadStep | null>(null);
	const running = useRef(false);
	const name = form.name.trim();

	function change(next: boolean) {
		if (step) return;
		setOpen(next);
		if (next) setForm(BLANK);
	}

	function pick(file: File | null) {
		const badFile = file && fileProblem(file);
		if (!file || badFile) return setForm((now) => ({ ...now, chosen: null, badFile, failed: null }));
		setForm({ chosen: chosenFile(file), name: suggestedName(file), badFile: null, failed: null });
	}

	async function upload() {
		const { chosen } = form;
		if (running.current || !chosen || !name) return;
		running.current = true;
		setForm((now) => ({ ...now, failed: null }));
		setStep({ at: "sending", share: 0 });
		const result = await uploadFile(chosen, name, setStep);
		running.current = false;
		setStep(null);
		if (result.status === "uploaded") {
			setOpen(false);
			toast({ tone: "success", message: `“${name}” is in your church plant's library.` });
		} else if (result.badFile) setForm((now) => ({ ...now, chosen: null, badFile: result.message }));
		else setForm((now) => ({ ...now, failed: result.message }));
	}

	return (
		<Dialog open={open} onOpenChange={change}>
			<DialogTrigger asChild>
				<Button variant="secondary" icon={Upload01Icon}>
					Upload a file
				</Button>
			</DialogTrigger>
			<DialogContent size="md">
				<form
					noValidate
					className="contents"
					onSubmit={(event) => {
						event.preventDefault();
						void upload();
					}}
				>
					<DialogHeader
						title="Upload a file"
						description="Everyfield keeps the file exactly as it is. Everyone in your church plant can open and download it."
					/>
					<DialogBody className="flex flex-col gap-5">
						<Field label="File" hint={`${CHURCH_UPLOAD_ACCEPTS}.`} error={form.badFile}>
							<FilePicker
								file={form.chosen?.file ?? null}
								accept={ACCEPT}
								purpose="to upload"
								disabled={step !== null}
								onChange={pick}
							/>
						</Field>
						{form.chosen ? (
							<Field
								label="Document name"
								hint="This is the name in the library and on the downloaded file."
								error={name ? undefined : "Give the document a name."}
							>
								<Input
									value={form.name}
									maxLength={200}
									disabled={step !== null}
									onChange={(event) => setForm((now) => ({ ...now, name: event.target.value, failed: null }))}
								/>
							</Field>
						) : null}
						<Progress step={step} />
						<InlineAlert>{form.failed}</InlineAlert>
					</DialogBody>
					<DialogFooter>
						<DialogClose asChild>
							<Button variant="secondary" disabled={step !== null}>
								Cancel
							</Button>
						</DialogClose>
						<Button type="submit" variant="primary" loading={step !== null} disabled={!form.chosen || !name}>
							{form.failed ? "Try again" : "Upload"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function Progress({ step }: { step: UploadStep | null }) {
	const sending = step?.at === "sending";
	const percent = sending ? Math.round(step.share * 100) : 100;
	return (
		<div role="status" className="empty:sr-only">
			{step ? (
				<div className="flex flex-col gap-2 text-sm text-text-2">
					<span>
						{sending ? "Uploading the file" : "Checking and saving the file"}
						{sending ? (
							<span aria-hidden="true" className="tabular-nums">
								{" "}
								· {percent}%
							</span>
						) : null}
					</span>
					<span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-surface-2">
						<span
							className="block h-full rounded-full bg-ink transition-[width] duration-150 motion-reduce:transition-none"
							style={{ width: `${percent}%` }}
						/>
					</span>
				</div>
			) : null}
		</div>
	);
}
