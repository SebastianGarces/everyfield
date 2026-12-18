"use client";

import { Archive02Icon, Delete02Icon, Download01Icon } from "@hugeicons/core-free-icons";
import { CHURCH_UPLOAD_TYPES, type ChurchUploadRecord } from "@everyfield/contracts/documents";
import { Button, Card, ConfirmDialog, PageHeader } from "@everyfield/ui/controls";
import { KeyValue, KeyValueList, Tag } from "@everyfield/ui/display";
import { Icon } from "@everyfield/ui/foundations";
import { useChurchZone } from "../../../components/church-zone.ts";
import { fileSize } from "../../../components/FilePicker.tsx";
import { savedWhen } from "../model.ts";
import { ChurchPdf } from "./ChurchPdf.tsx";
import { archiveChurchDocument, deleteChurchDocument, type ChurchActionResult } from "./actions.ts";

export function UploadedFileScreen({ upload, canManage }: { upload: ChurchUploadRecord; canManage: boolean }) {
	const download = `/documents/church/${upload.id}/download`;
	const zone = useChurchZone();
	const type = CHURCH_UPLOAD_TYPES[upload.type].label;

	const refusalOf = (result: ChurchActionResult | undefined, done: string) => {
		if (result?.status === "refused") return { refused: result.message };
		if (result?.status === "lost") return { refused: `The connection dropped. Nothing was ${done}.` };
	};

	return (
		<>
			<PageHeader
				breadcrumb={[
					{ label: "Documents", href: "/documents" },
					{ label: "Church documents", href: "/documents/church" },
					{ label: upload.title },
				]}
				title={upload.title}
				subtitle={
					<span className="flex flex-wrap items-center gap-x-3 gap-y-2">
						{upload.archived ? <Tag tone="amber">Archived</Tag> : null}
						<Tag>Uploaded file</Tag>
					</span>
				}
				actions={
					<>
						<Button asChild variant="primary">
							<a href={download}>
								<Icon icon={Download01Icon} size={18} />
								Download
							</a>
						</Button>
						{canManage && !upload.archived ? (
							<ConfirmDialog
								trigger={
									<Button variant="secondary" icon={Archive02Icon}>
										Archive
									</Button>
								}
								title={`Archive "${upload.title}"?`}
								description="The file leaves your church plant's library. An Owner or Admin can restore it from Archived documents."
								consequences={["Its link still opens it, and everyone in your church plant can still download it."]}
								confirmLabel="Archive file"
								onConfirm={async () => refusalOf(await archiveChurchDocument(upload.id, upload.revision), "archived")}
							/>
						) : null}
						{canManage ? (
							<ConfirmDialog
								trigger={
									<Button variant="secondary" icon={Delete02Icon}>
										Delete
									</Button>
								}
								tone="danger"
								title={`Delete "${upload.title}"?`}
								description="The file leaves Everyfield for everyone in your church plant, and it cannot be restored."
								consequences={[
									"No one can open or download it here again.",
									"Copies that people already downloaded are not affected.",
								]}
								confirmLabel="Delete file"
								onConfirm={async () => refusalOf(await deleteChurchDocument(upload.id, upload.revision), "deleted")}
							/>
						) : null}
					</>
				}
			/>
			{upload.archived ? (
				<p
					role="status"
					className="mb-4 rounded-card bg-surface-raised px-4 py-3 text-md text-text-2 shadow-[0_0_0_1px_var(--ef-line)]"
				>
					Archived by {upload.archived.by ?? "a former member"} on {savedWhen(upload.archived.at, zone)}. It can still
					be downloaded.
				</p>
			) : null}
			{upload.type === "pdf" ? (
				<section aria-label="Preview" className="mx-auto mb-6 w-full max-w-[880px]">
					<ChurchPdf key={download} title={upload.title} src={download} page={{ width: 612, height: 792 }} />
				</section>
			) : null}
			<Card className="max-w-[640px]">
				<KeyValueList>
					<KeyValue k="File type" value={type} />
					<KeyValue k="Size" value={fileSize(upload.byteCount)} />
					<KeyValue k="Uploaded by" value={upload.uploadedBy ?? "A former member"} />
					<KeyValue
						k="Uploaded"
						value={<time dateTime={upload.uploadedAt}>{savedWhen(upload.uploadedAt, zone)}</time>}
					/>
				</KeyValueList>
			</Card>
		</>
	);
}
