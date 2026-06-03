"use client"

import useSWR from "swr"
import { Bell, CheckCheck, Info, TriangleAlert, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { notificationApi, type Notification } from "@/lib/api"
import { useAuth } from "@/components/auth-provider"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

const typeIcon = {
  INFO: Info,
  SUCCESS: CheckCircle2,
  WARNING: TriangleAlert,
}
const typeColor = {
  INFO: "text-chart-1",
  SUCCESS: "text-chart-3",
  WARNING: "text-chart-4",
}

export function NotificationsView() {
  const { user } = useAuth()
  const userId = user?.id ?? "anon"
  const { data: notifications, isLoading, mutate } = useSWR(["notifications", userId], () => notificationApi.list(), {
    refreshInterval: 5000,
  })
  const { data: settings, mutate: mutateSettings } = useSWR(["notification-settings", userId], () => notificationApi.getSettings())

  async function markRead(n: Notification) {
    if (n.read) return
    await notificationApi.markRead(n.id)
    mutate()
  }

  async function markAll() {
    await notificationApi.markAllRead()
    toast.success("Toutes les notifications sont lues")
    mutate()
  }

  async function toggleSetting(key: keyof NonNullable<typeof settings>, value: boolean) {
    if (!settings) return
    const next = { ...settings, [key]: value }
    mutateSettings(next, false)
    await notificationApi.updateSettings(next)
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Vos alertes et préférences."
        action={
          <Button variant="outline" onClick={markAll}>
            <CheckCheck className="size-4" /> Tout marquer comme lu
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Récentes</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-10">
                <Spinner className="size-5 text-primary" />
              </div>
            ) : (notifications ?? []).length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
                <Bell className="size-8 opacity-40" />
                Aucune notification
              </div>
            ) : (
              <ul className="flex flex-col">
                {(notifications ?? []).map((n) => {
                  const Icon = typeIcon[n.type]
                  return (
                    <li key={n.id}>
                      <button
                        onClick={() => markRead(n)}
                        className={cn(
                          "flex w-full items-start gap-3 rounded-md p-3 text-left transition-colors hover:bg-secondary",
                          !n.read && "bg-primary/5",
                        )}
                      >
                        <Icon className={cn("mt-0.5 size-5 shrink-0", typeColor[n.type])} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">{n.title}</p>
                          <p className="text-sm text-muted-foreground">{n.message}</p>
                          <p className="mt-1 text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleString("fr-FR")}</p>
                        </div>
                        {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Préférences</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {settings && (
              <>
                <SettingRow id="email" label="Notifications par email" checked={settings.emailEnabled} onChange={(v) => toggleSetting("emailEnabled", v)} />
                <SettingRow id="push" label="Notifications push" checked={settings.pushEnabled} onChange={(v) => toggleSetting("pushEnabled", v)} />
                <SettingRow id="courses" label="Mises à jour des cours" checked={settings.courseUpdates} onChange={(v) => toggleSetting("courseUpdates", v)} />
                <SettingRow id="quizzes" label="Rappels de quiz" checked={settings.quizReminders} onChange={(v) => toggleSetting("quizReminders", v)} />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function SettingRow({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="text-sm font-normal">{label}</Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}
