"use client";

import { createContext, use } from "react";

export const ChurchZoneContext = createContext<string>("UTC");
export const useChurchZone = () => use(ChurchZoneContext);
