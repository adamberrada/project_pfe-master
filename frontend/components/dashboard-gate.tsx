"use client"

import type { ReactNode } from "react"
import { AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

interface DashboardGateProps<T> {
  isLoading: boolean
  error: Error | undefined
  data: T | undefined
  onRetry: () => void
  children: (data: T) => ReactNode
}

export function DashboardGate<T>({ isLoading, error, data, onRetry, children }: DashboardGateProps<T>) {
  if (isLoading && !data) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-16 text-center">
        <AlertCircle className="size-10 text-destructive" />
        <div className="space-y-2">
          <p className="font-medium">Impossible de charger le tableau de bord</p>
          <p className="text-sm text-muted-foreground">{error.message}</p>
          <p className="text-sm text-muted-foreground">
            Vérifiez que le service analytics est démarré (port 8085) ou activez{" "}
            <code className="rounded bg-muted px-1">NEXT_PUBLIC_USE_MOCK=true</code> dans{" "}
            <code className="rounded bg-muted px-1">.env.local</code>.
          </p>
        </div>
        <Button variant="outline" onClick={onRetry}>
          Réessayer
        </Button>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  return <>{children(data)}</>
}
