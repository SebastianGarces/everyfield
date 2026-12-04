import { tokenRoute } from "@/server/platform/boundary";
import { qaStopRoute } from "@/server/qa-stop";

export const dynamic = "force-dynamic";

export const POST = tokenRoute(qaStopRoute);
