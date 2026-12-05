import type { listVenuesRequest } from "@everyfield/contracts/meetings";
import type { z } from "zod";
import { readsFrom } from "../../components/get-reads.ts";
import type { GET } from "./read.ts";

const get = readsFrom<typeof GET>("/meetings/read");

export const searchPeople = (query: string) => get("people", query);
export const listMinistries = () => get("ministries");
export const previewRoster = (meetingId: string) => get("roster", { meetingId });
export const listVenues = (request: z.input<typeof listVenuesRequest>) => get("venues", request);
export const getVenue = (venueId: string) => get("venue", { venueId });
export const reloadMeeting = (meetingId: string) => get("meeting", { meetingId });
export const visionReport = () => get("report");
export const reloadCheckIn = (meetingId: string) => get("checkIn", { meetingId });
export const evaluationHistory = (meetingId: string) => get("evaluations", { meetingId });
export const linkedTasks = (meetingId: string) => get("linkedTasks", { meetingId });
