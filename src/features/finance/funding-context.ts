"use client";

import { createContext, useContext } from "react";
import type { buildFundingQueue } from "./board-funding";

// undefined when unavailable, null while the current user's session is loading.
export const FundingContext = createContext<ReturnType<typeof buildFundingQueue> | null | undefined>(undefined);

export function useFundingQueue() {
  return useContext(FundingContext);
}
