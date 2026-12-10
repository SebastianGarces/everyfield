import { z } from "zod";
import { MINISTRY_RESPONSIBILITIES } from "../intelligence/facts.ts";

export const TEMPLATE_VERSION = "2";
export const teamState = z.enum(["forming", "active", "paused"]);
export const leaderSource = z.enum(["explicit", "role_derived", "legacy"]);
export const templateKey = z.string().trim().min(1).max(80);
export const roleKey = z.string().trim().min(1).max(80);
export const teamName = z.string().trim().min(1).max(200);
export const teamText = z.string().trim().min(1).max(2000);
export const teamIcon = z.string().trim().min(1).max(40);

type PlaybookKey = (typeof MINISTRY_RESPONSIBILITIES)[number]["key"];
const playbookKeys = MINISTRY_RESPONSIBILITIES.map((r) => r.key) as [PlaybookKey, ...PlaybookKey[]];
export const playbookResponsibility = z.enum(playbookKeys);
export const roleResponsibility = z.enum([...playbookKeys, "prayer"]);
export type RoleResponsibility = z.infer<typeof roleResponsibility>;
