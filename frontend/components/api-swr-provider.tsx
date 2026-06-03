"use client"

import type { ReactNode } from "react"
import { SWRConfig } from "swr"

/** Shared SWR defaults — less refetch noise, faster perceived navigation. */
export function ApiSWRProvider({ children }: { children: ReactNode }) {
  return (
    <SWRConfig
      value={{
        revalidateOnFocus: false,
        revalidateIfStale: false,
        dedupingInterval: 10_000,
        errorRetryCount: 1,
        keepPreviousData: true,
      }}
    >
      {children}
    </SWRConfig>
  )
}
