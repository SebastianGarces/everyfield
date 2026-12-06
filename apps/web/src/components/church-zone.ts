"use client";

import { createContext, use } from "react";

export const ChurchZoneContext = createContext<string>("UTC");
export const useChurchZone = () => use(ChurchZoneContext);

export const frameZone = (seated: boolean, churchZone: string, viewerZone: string | null): string =>
	seated ? churchZone : (viewerZone ?? churchZone);
