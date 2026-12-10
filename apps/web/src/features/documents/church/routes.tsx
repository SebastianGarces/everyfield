import { getViewer } from "@/server/request-context";
import { requireActor } from "@/server/sign-in";
import { recordId } from "@everyfield/contracts/common";
import { Button, Card, PageState, Skeleton } from "@everyfield/ui/controls";
import type { RequestActor } from "@everyfield/domain/access";
import type { Metadata } from "next";
import Link from "next/link";
import { NotAvailable } from "../../access/AccessStates";
import { AFTER_SIGN_IN } from "../../identity/SignInScreen";
import { ArchivedLibrary } from "./ArchivedLibrary.tsx";
import { ChurchDocumentScreen } from "./ChurchDocumentScreen.tsx";
import { ChurchLibrary } from "./ChurchLibrary.tsx";
import { UploadedFileScreen } from "./UploadedFileScreen.tsx";
import { canManageChurch, loadArchived, loadChurchDocument, loadLibrary, loadUploadedFile } from "./server.ts";

export const churchLibraryMetadata: Metadata = { title: "Church documents", robots: { index: false, follow: false } };
export const churchArchivedMetadata: Metadata = {
	title: "Archived documents",
	robots: { index: false, follow: false },
};
export const churchDocumentMetadata: Metadata = { title: "Church document", robots: { index: false, follow: false } };

export async function ChurchLibraryPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const authority = await requireActor("/documents/church");
	if (!authority) return <Unavailable />;
	const loaded = await loadLibrary(authority);
	if (loaded.status === "lost") return <Failed />;
	if (loaded.status === "refused") return <Unavailable />;
	return (
		<ChurchLibrary
			documents={loaded.value.documents}
			uploads={loaded.value.uploads}
			templates={loaded.value.templates}
			churchTemplates={loaded.value.churchTemplates}
			canManage={canManageChurch(authority)}
			notice={noticeOf(await searchParams)}
		/>
	);
}

function noticeOf(params: Record<string, string | string[] | undefined>) {
	if (params.restored === "1") return "restored" as const;
	if (params.archived === "1") return "archived" as const;
	if (params.deleted === "1") return "deleted" as const;
	return null;
}

export async function ChurchArchivedPage() {
	const authority = await requireActor("/documents/church/archived");
	if (!authority) return <Unavailable />;
	if (!canManageChurch(authority)) return <NotAvailablePage />;
	const loaded = await loadArchived(authority);
	if (loaded.status === "lost") return <Failed />;
	if (loaded.status === "refused") return <NotAvailablePage />;
	return <ArchivedLibrary {...loaded.value} />;
}

function NotAvailablePage() {
	return (
		<div className="py-12">
			<Card className="mx-auto max-w-[560px]">
				<NotAvailable scope="page" homeHref={AFTER_SIGN_IN} />
			</Card>
		</div>
	);
}

export async function ChurchDocumentPage({ params }: { params: Promise<{ documentId: string }> }) {
	const raw = (await params).documentId;
	const authority = await requireActor(`/documents/church/${encodeURIComponent(raw)}`);
	if (!authority) return <Unavailable />;
	const id = recordId.safeParse(raw);
	if (!id.success) return <Missing />;
	const loaded = await loadChurchDocument(authority, id.data);
	if (loaded.status === "lost") return <Failed />;
	if (loaded.status === "refused") return <UploadedFile authority={authority} documentId={id.data} />;
	if (loaded.status === "deleted") return <Deleted />;
	const canManage = canManageChurch(authority);
	const { brands, template, mergeValues } = loaded.value;
	return (
		<ChurchDocumentScreen
			doc={loaded.value.view}
			editable={canManage && brands ? { document: loaded.value.document, brands, template, mergeValues } : null}
			canManage={canManage}
			exports={loaded.value.exports}
			revisions={loaded.value.revisions}
			revisionsTruncated={loaded.value.revisionsTruncated}
			viewerName={(await getViewer()).displayName || null}
		/>
	);
}

async function UploadedFile({ authority, documentId }: { authority: RequestActor; documentId: string }) {
	const loaded = await loadUploadedFile(authority, documentId);
	if (loaded.status === "lost") return <Failed />;
	if (loaded.status === "refused") return <Missing />;
	if (loaded.status === "deleted") return <Deleted />;
	return <UploadedFileScreen upload={loaded.value} canManage={canManageChurch(authority)} />;
}

function Unavailable() {
	return (
		<PageState page="Church documents" tone="lock" title="Church documents need a church plant seat">
			Sign in with a seat on a church plant to read its documents.
		</PageState>
	);
}

function Missing() {
	return (
		<PageState
			page="Document not found"
			breadcrumb={[{ label: "Church documents", href: "/documents/church" }]}
			tone="neutral"
			title="This document is not available"
		>
			It may have been deleted, or it belongs to another church plant.
		</PageState>
	);
}

function Deleted() {
	return (
		<PageState
			page="Document deleted"
			breadcrumb={[{ label: "Church documents", href: "/documents/church" }]}
			tone="neutral"
			title="This document was deleted"
			actions={
				<Button asChild variant="primary">
					<Link href="/documents/church">Back to Church documents</Link>
				</Button>
			}
		>
			Nothing from it can be opened or downloaded any more.
		</PageState>
	);
}

function Failed() {
	return (
		<PageState page="Church documents" tone="error" title="We could not load church documents">
			This is a loading problem. Nothing was changed. Try again in a moment.
		</PageState>
	);
}

export function ChurchLoading() {
	return (
		<div aria-busy="true" className="flex flex-col gap-5">
			<span className="sr-only" role="status">
				Loading
			</span>
			<Skeleton className="h-14 w-72" />
			<Skeleton className="h-6 w-96 max-w-full rounded-md" />
			<Skeleton className="mx-auto aspect-[612/792] w-full max-w-[880px] rounded-none" />
		</div>
	);
}
