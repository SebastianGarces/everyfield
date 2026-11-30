import { readsFrom, refusalAs } from "../../components/get-reads.ts";
import type { GET } from "./read.ts";
import { lost } from "@everyfield/contracts/common";

const get = readsFrom<typeof GET>("/launch/read");

export const readGatheringOffers = () => refusalAs(get("offers"), () => lost);
export const suggestGuests = (query: string) => refusalAs(get("guests", { query }), () => lost);
export const readLaunchHistory = () => refusalAs(get("history"), () => lost);
