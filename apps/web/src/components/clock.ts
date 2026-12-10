import { churchDay } from "@everyfield/contracts/common";

export const localToday = () => churchDay(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);
