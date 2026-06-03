"use client"

import { useRouter } from "next/navigation"
import { Construction, LogOut } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { Button } from "@/components/ui/button"
import { setMaintenance } from "@/lib/maintenance"

export function MaintenanceScreen() {
  const { logout } = useAuth()
  const router = useRouter()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Construction className="size-8" />
      </div>
      <div className="max-w-md space-y-2">
        <h1 className="text-balance text-2xl font-semibold text-foreground">Site en maintenance</h1>
        <p className="text-pretty leading-relaxed text-muted-foreground">
          La plateforme est momentanément indisponible. Un administrateur a suspendu l&apos;accès pour effectuer une
          maintenance. Merci de réessayer plus tard.
        </p>
      </div>
      <Button
        variant="outline"
        onClick={async () => {
          setMaintenance(false)
          await logout()
          router.replace("/login")
        }}
      >
        <LogOut className="size-4" />
        Se déconnecter
      </Button>
    </div>
  )
}
