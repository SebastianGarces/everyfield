import { sendPhone } from "@/features/notifications/push";
import { privateStorage } from "@everyfield/db/schema";
import { cleanupDatabase, jobDatabase } from "@/server/database";
import { digestMailPass, digestsMount } from "@/server/jobs/digest-mount";
import { noticeMailPass, notificationsMount } from "@/features/notifications/worker";
import { evryEffectPorts } from "@/server/evry";
import { runDueInvitationMail } from "@/server/invitations";
import { identityMailPass } from "@/server/identity";
import { organizationMailPass } from "@/features/organizations/mount";
import { onboardingMailPass } from "@/features/onboarding/mount";
import { settingsMailPass } from "@/features/settings/mail";
import { feedbackMailPass } from "@/features/feedback/mail";
import { feedbackPublicationMount } from "@/features/feedback/publication";
import { wikiEmbeddingMount } from "@/features/wiki/embedding";
import { deliveryTransport, mailReady, queuedMailTransport } from "@/server/mail/transport";
import { scheduledJobs, scheduledMessages, unsubscribedCancels, upNextSweep } from "@/server/jobs/scheduled";
import { cronRoute } from "@/server/platform/cron";
import { loggedRoute } from "@/server/platform/boundary";
import { assessmentsMount } from "@/server/jobs/assessment";
import { serverEnv } from "@/server/config";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export const GET = loggedRoute(async function GET(request: Request): Promise<Response> {
	const db = jobDatabase();
	const ready = mailReady();
	return cronRoute(
		serverEnv().CRON_SECRET,
		scheduledJobs({
			db,
			storage: privateStorage(),
			cleanup: cleanupDatabase(),
			effects: evryEffectPorts(),
			digests: digestsMount(db),
			notifications: notificationsMount(db),
			phone: sendPhone,
			feedbackPublication: feedbackPublicationMount(db),
			wikiEmbedding: wikiEmbeddingMount(db),
			assessments: await assessmentsMount(db),
			upNext: upNextSweep(db),
			mail: ready ? (limit, until) => runDueInvitationMail(queuedMailTransport(ready), limit, until) : null,
			messages: ready ? scheduledMessages(db, deliveryTransport(ready), ready.keys) : null,
			messageCancels: ready ? unsubscribedCancels(db, deliveryTransport(ready)) : null,
			mountMail: ready
				? {
						identity: identityMailPass(queuedMailTransport(ready)),
						organization: organizationMailPass(queuedMailTransport(ready)),
						settings: settingsMailPass(queuedMailTransport(ready)),
						onboarding: onboardingMailPass(queuedMailTransport(ready)),
						notice: noticeMailPass(db, queuedMailTransport(ready)),
						digest: digestMailPass(db, queuedMailTransport(ready)),
						feedback: feedbackMailPass(queuedMailTransport(ready)),
					}
				: undefined,
		}),
	)(request);
});
