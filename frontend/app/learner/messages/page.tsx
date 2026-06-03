"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { platformApi } from "@/lib/api"
import { useAuth } from "@/components/auth-provider"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty"
import { Mail, Check, Clock, MessageSquare } from "lucide-react"

export default function LearnerMessagesPage() {
  const { user } = useAuth()
  const { data, isLoading } = useSWR(
    user?.email ? ["my-messages", user.email] : null,
    () => platformApi.getMyContacts(user!.email!),
  )

  const messages = data ?? []

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Mes messages" description="Consultez l'historique de vos échanges avec le support." />
      {messages.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <Empty>
              <EmptyMedia variant="icon">
                <MessageSquare className="size-6" />
              </EmptyMedia>
              <EmptyTitle>Aucun message</EmptyTitle>
              <EmptyDescription>Vous n'avez envoyé aucun message de contact.</EmptyDescription>
            </Empty>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <Card key={m.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
                <div className="min-w-0">
                  <CardTitle className="text-base">{m.subject}</CardTitle>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {new Date(m.createdAt).toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <Badge variant={m.resolved ? "outline" : "default"} className="shrink-0 gap-1">
                  {m.resolved ? <Check className="size-3" /> : <Clock className="size-3" />}
                  {m.resolved ? "Résolu" : "En attente"}
                </Badge>
              </CardHeader>
              <Separator />
              <CardContent className="space-y-3 pt-4">
                <div className="rounded-lg bg-muted/50 p-3 text-sm">{m.message}</div>
                {m.adminNotes && (
                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <Mail className="size-3.5" />
                      Réponse du support
                    </p>
                    <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
                      {m.adminNotes}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
