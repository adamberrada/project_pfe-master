"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { Check, Mail, MailOpen, Search, Send, Inbox, CircleDot, Reply } from "lucide-react"
import { platformApi } from "@/lib/api"
import type { ContactMessage } from "@/lib/api/types"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty"

type FilterKey = "all" | "new" | "resolved"

function initials(name: string | null | undefined) {
  return (name ?? "")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "?"
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })
}

function StatCard({ label, value, icon: Icon, accent }: { label: string; value: number; icon: typeof Mail; accent?: boolean }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            accent ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
          )}
        >
          <Icon className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="text-2xl font-bold leading-none">{value}</p>
          <p className="mt-1 truncate text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export function ContactsInbox() {
  const { data, isLoading, mutate } = useSWR("admin-contacts", () => platformApi.getContacts())
  const [filter, setFilter] = useState<FilterKey>("all")
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [replyText, setReplyText] = useState("")
  const [sending, setSending] = useState(false)

  const messages = data ?? []

  const counts = useMemo(
    () => ({
      all: messages.length,
      new: messages.filter((m) => !m.resolved).length,
      resolved: messages.filter((m) => m.resolved).length,
    }),
    [messages],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return messages
      .filter((m) => (filter === "new" ? !m.resolved : filter === "resolved" ? m.resolved : true))
      .filter((m) =>
        q
          ? m.name.toLowerCase().includes(q) ||
            m.email.toLowerCase().includes(q) ||
            m.subject.toLowerCase().includes(q) ||
            m.message.toLowerCase().includes(q)
          : true,
      )
  }, [messages, filter, query])

  const selected = messages.find((m) => m.id === selectedId) ?? null

  async function resolve(id: string) {
    await platformApi.resolveContact(id, "")
    toast.success("Message marqué comme résolu")
    mutate()
  }

  async function handleReply() {
    if (!selected || !replyText.trim()) return
    setSending(true)
    try {
      await platformApi.replyToContact(selected.id, replyText.trim())
      toast.success(`Réponse envoyée à ${selected.email}`)
      setReplyText("")
      mutate()
    } catch {
      toast.error("Erreur lors de l'envoi de la réponse")
    } finally {
      setSending(false)
    }
  }

  const filterTabs: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "Tous", count: counts.all },
    { key: "new", label: "Nouveaux", count: counts.new },
    { key: "resolved", label: "Résolus", count: counts.resolved },
  ]

  return (
    <div className="space-y-6">
      {/* Statistiques */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Messages au total" value={counts.all} icon={Inbox} />
        <StatCard label="En attente de réponse" value={counts.new} icon={CircleDot} accent />
        <StatCard label="Résolus" value={counts.resolved} icon={Check} />
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      ) : messages.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Mail className="size-6" />
            </EmptyMedia>
            <EmptyTitle>Aucun message</EmptyTitle>
            <EmptyDescription>Les messages de contact apparaîtront ici.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,360px)_1fr]">
          {/* Liste des messages */}
          <Card className="overflow-hidden">
            <div className="space-y-3 border-b p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher un message…"
                  className="pl-9"
                  aria-label="Rechercher un message"
                />
              </div>
              <div className="flex gap-1.5">
                {filterTabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setFilter(t.key)}
                    className={cn(
                      "flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
                      filter === t.key
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/70",
                    )}
                  >
                    {t.label}
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-[10px] font-semibold tabular-nums",
                        filter === t.key ? "bg-primary-foreground/20" : "bg-background/80",
                      )}
                    >
                      {t.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[520px] divide-y overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">Aucun résultat.</p>
              ) : (
                filtered.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(m.id)
                      setReplyText("")
                    }}
                    className={cn(
                      "flex w-full items-start gap-3 p-3 text-left transition-colors hover:bg-muted/50",
                      selectedId === m.id && "bg-muted",
                    )}
                  >
                    <Avatar className="size-9 shrink-0">
                      <AvatarFallback className={cn("text-xs", !m.resolved && "bg-primary/10 text-primary")}>
                        {initials(m.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={cn("truncate text-sm", !m.resolved ? "font-semibold" : "font-medium")}>{m.name}</p>
                        <span className="shrink-0 text-[11px] text-muted-foreground">{formatDate(m.createdAt)}</span>
                      </div>
                      <p className={cn("truncate text-xs", !m.resolved ? "font-medium text-foreground" : "text-muted-foreground")}>
                        {m.subject}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{m.message}</p>
                    </div>
                    {!m.resolved && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="Non lu" />}
                  </button>
                ))
              )}
            </div>
          </Card>

          {/* Panneau de lecture */}
          <Card className="overflow-hidden">
            {selected ? (
              <div className="flex h-full flex-col">
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <Avatar className="size-11">
                      <AvatarFallback className="bg-primary/10 text-primary">{initials(selected.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold leading-tight text-balance">{selected.subject}</h2>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {selected.name} · <span className="text-foreground/70">{selected.email}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">Reçu le {formatDate(selected.createdAt)}</p>
                    </div>
                  </div>
                  {selected.resolved ? (
                    <Badge variant="outline" className="gap-1 self-start">
                      <Check className="size-3" /> Résolu
                    </Badge>
                  ) : (
                    <Badge className="gap-1 self-start">
                      <CircleDot className="size-3" /> Nouveau
                    </Badge>
                  )}
                </div>

                <Separator />

                <div className="flex-1 p-5">
                  <div className="rounded-lg bg-muted/50 p-4 text-sm leading-relaxed text-pretty">{selected.message}</div>
                </div>

                <Separator />

                {/* Zone de réponse */}
                <div className="space-y-3 p-5">
                  <label htmlFor="reply" className="flex items-center gap-2 text-sm font-medium">
                    <Reply className="size-4 text-muted-foreground" />
                    Répondre à {selected.name}
                  </label>
                  <Textarea
                    id="reply"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Écrivez votre réponse à ${selected.email}…`}
                    rows={4}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={`mailto:${selected.email}?subject=Re: ${encodeURIComponent(selected.subject)}`}
                      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                    >
                      <Mail className="size-3.5" />
                      Ouvrir dans la messagerie
                    </a>
                    <div className="flex gap-2">
                      {!selected.resolved && (
                        <Button variant="outline" size="sm" onClick={() => resolve(selected.id)}>
                          <Check className="size-4" />
                          Marquer résolu
                        </Button>
                      )}
                      <Button size="sm" onClick={handleReply} disabled={!replyText.trim() || sending}>
                        {sending ? <Spinner className="size-4" /> : <Send className="size-4" />}
                        Envoyer
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 p-8 text-center">
                <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <MailOpen className="size-7" />
                </div>
                <div>
                  <p className="font-medium">Sélectionnez un message</p>
                  <p className="text-sm text-muted-foreground">Choisissez un message dans la liste pour le lire et y répondre.</p>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
