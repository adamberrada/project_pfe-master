"use client"

import useSWR from "swr"
import { useState } from "react"
import { Bell, CheckCheck, Info, TriangleAlert, CheckCircle2, RefreshCw, Sparkles } from "lucide-react"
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

const funQuotes = [
  { emoji: "🧑‍🏫", text: "Un prof donne des cours... un grand prof donne envie d'apprendre !" },
  { emoji: "🤓", text: "Tu as corrigé 50 copies aujourd'hui ? Prends un café ☕ et respire." },
  { emoji: "😂", text: "Pourquoi les profs aiment les quizzes ? Parce que ça leur donne l'impression de controler le chaos !" },
  { emoji: "🐱", text: "Fun fact : les chats peuvent aussi etre profs... mais ils donnent que des griffades." },
  { emoji: "🎓", text: "Un etudiant qui pose une question = un cerveau qui s'allume 💡" },
  { emoji: "🤪", text: "Statistique du jour : 100% des profs ont deja eu envie de tirer la sonnette d'alarme." },
  { emoji: "🧠", text: "Ton cerveau apres 3 heures de correction : 'Je suis un legume.'" },
  { emoji: "🚀", text: "Enseigner, c'est planter des graines qui deviendront des fusees !" },
  { emoji: "🍕", text: "Vendredi + pas de copies = le vrai bonheur du prof." },
  { emoji: "🎭", text: "Le vrai talent du prof : faire semblant de ne pas avoir sommeil pendant la reunion." },
]

export function NotificationsView({ showPreferences = true }: { showPreferences?: boolean }) {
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
        description="Vos alertes et preferences."
        action={
          <Button variant="outline" onClick={markAll}>
            <CheckCheck className="size-4" /> Tout marquer comme lu
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Recent</CardTitle>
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

        {showPreferences ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Preferences</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {settings && (
                <>
                  <SettingRow id="email" label="Notifications par email" checked={settings.emailEnabled} onChange={(v) => toggleSetting("emailEnabled", v)} />
                  <SettingRow id="push" label="Notifications push" checked={settings.pushEnabled} onChange={(v) => toggleSetting("pushEnabled", v)} />
                  <SettingRow id="courses" label="Mises a jour des cours" checked={settings.courseUpdates} onChange={(v) => toggleSetting("courseUpdates", v)} />
                  <SettingRow id="quizzes" label="Rappels de quiz" checked={settings.quizReminders} onChange={(v) => toggleSetting("quizReminders", v)} />
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <FunCard />
        )}
      </div>
    </div>
  )
}

function FunCard() {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * funQuotes.length))
  const quote = funQuotes[index]

  return (
    <Card className="relative overflow-hidden border-purple-500/30 bg-gradient-to-br from-purple-950/60 to-pink-950/60">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(168,85,247,0.15)_0%,transparent_60%)]" />
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base text-purple-300">
          <Sparkles className="size-4 text-pink-400" />
          Coin du Fun
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4 text-center">
        <p className="text-sm italic leading-relaxed text-gray-300">&ldquo;{quote.text}&rdquo;</p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIndex((prev) => (prev + 1) % funQuotes.length)}
          className="mt-1 gap-1.5 text-xs text-purple-400 hover:text-purple-300"
        >
          <RefreshCw className="size-3" /> Une autre
        </Button>
      </CardContent>
    </Card>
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
