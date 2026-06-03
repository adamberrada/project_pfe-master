"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import {
  Bell,
  CheckCircle2,
  GraduationCap,
  Info,
  Megaphone,
  Pencil,
  Send,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Users,
  UsersRound,
} from "lucide-react"
import { notificationApi, type AdminNotification, type NotificationAudience } from "@/lib/api"
import { AdminStatCard } from "@/components/admin/admin-stat-card"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"

type AdminType = AdminNotification["type"]

const audienceLabels: Record<NotificationAudience, string> = {
  ALL: "Tous",
  LEARNER: "Apprenants",
  TEACHER: "Enseignants",
  SUBADMIN: "Sous-admins",
}

const audienceIcon: Record<NotificationAudience, typeof Users> = {
  ALL: UsersRound,
  LEARNER: GraduationCap,
  TEACHER: Users,
  SUBADMIN: ShieldCheck,
}

const typeLabels: Record<AdminType, string> = {
  INFO: "Information",
  SUCCESS: "Succès",
  WARNING: "Avertissement",
}

const typeIcon: Record<AdminType, typeof Info> = {
  INFO: Info,
  SUCCESS: CheckCircle2,
  WARNING: TriangleAlert,
}

const typeColor: Record<AdminType, string> = {
  INFO: "text-chart-1",
  SUCCESS: "text-chart-3",
  WARNING: "text-chart-4",
}

type Filter = "ALL_F" | NotificationAudience

export function NotificationBroadcast() {
  const { data, isLoading, mutate } = useSWR("admin-notifications", () => notificationApi.listSent())

  const [filter, setFilter] = useState<Filter>("ALL_F")

  // Dialog (envoyer / modifier)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<AdminNotification | null>(null)
  const [title, setTitle] = useState("")
  const [message, setMessage] = useState("")
  const [type, setType] = useState<AdminType>("INFO")
  const [audience, setAudience] = useState<NotificationAudience>("ALL")
  const [busy, setBusy] = useState(false)

  const items = data ?? []

  const stats = useMemo(
    () => ({
      total: items.length,
      learners: items.filter((n) => n.audience === "LEARNER" || n.audience === "ALL").length,
      teachers: items.filter((n) => n.audience === "TEACHER" || n.audience === "ALL").length,
      subadmins: items.filter((n) => n.audience === "SUBADMIN" || n.audience === "ALL").length,
    }),
    [items],
  )

  const filtered = useMemo(
    () => (filter === "ALL_F" ? items : items.filter((n) => n.audience === filter)),
    [items, filter],
  )

  function openCreate() {
    setEditing(null)
    setTitle("")
    setMessage("")
    setType("INFO")
    setAudience("ALL")
    setDialogOpen(true)
  }

  function openEdit(n: AdminNotification) {
    setEditing(n)
    setTitle(n.title)
    setMessage(n.message)
    setType(n.type)
    setAudience(n.audience)
    setDialogOpen(true)
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !message.trim()) return
    setBusy(true)
    try {
      if (editing) {
        await notificationApi.updateSent(editing.id, { title, message, type, audience })
        toast.success("Notification modifiée")
      } else {
        await notificationApi.send({ title, message, type, audience })
        toast.success(`Notification envoyée à : ${audienceLabels[audience]}`)
      }
      setDialogOpen(false)
      mutate()
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  async function remove(n: AdminNotification) {
    await notificationApi.removeSent(n.id)
    toast.success("Notification supprimée")
    mutate()
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard label="Notifications envoyées" value={stats.total} icon={Megaphone} />
        <AdminStatCard label="Vers apprenants" value={stats.learners} icon={GraduationCap} />
        <AdminStatCard label="Vers enseignants" value={stats.teachers} icon={Users} />
        <AdminStatCard label="Vers sous-admins" value={stats.subadmins} icon={ShieldCheck} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList>
            <TabsTrigger value="ALL_F">Toutes</TabsTrigger>
            <TabsTrigger value="LEARNER">Apprenants</TabsTrigger>
            <TabsTrigger value="TEACHER">Enseignants</TabsTrigger>
            <TabsTrigger value="SUBADMIN">Sous-admins</TabsTrigger>
            <TabsTrigger value="ALL">Tous</TabsTrigger>
          </TabsList>
        </Tabs>
        <Button onClick={openCreate}>
          <Send className="size-4" />
          Envoyer une notification
        </Button>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      ) : (
        <Card className="overflow-hidden p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead>Notification</TableHead>
                <TableHead className="hidden sm:table-cell">Public</TableHead>
                <TableHead className="hidden lg:table-cell">Envoyée le</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((n) => {
                const Icon = typeIcon[n.type]
                const AudIcon = audienceIcon[n.audience]
                return (
                  <TableRow key={n.id}>
                    <TableCell>
                      <div className="flex items-start gap-3">
                        <Icon className={cn("mt-0.5 size-5 shrink-0", typeColor[n.type])} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{n.title}</p>
                          <p className="line-clamp-1 text-xs text-muted-foreground">{n.message}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge variant="outline" className="gap-1">
                        <AudIcon className="size-3" />
                        {audienceLabels[n.audience]}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">
                      {new Date(n.createdAt).toLocaleDateString("fr-FR")}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button size="icon" variant="ghost" onClick={() => openEdit(n)} aria-label="Modifier">
                          <Pencil className="size-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="icon" variant="ghost" className="text-destructive" aria-label="Supprimer">
                              <Trash2 className="size-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Supprimer cette notification ?</AlertDialogTitle>
                              <AlertDialogDescription>
                                {'"'}{n.title}{'"'} sera définitivement supprimée. Cette action est irréversible.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Annuler</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => remove(n)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Supprimer
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
                      <Bell className="size-8 opacity-40" />
                      Aucune notification dans cette catégorie
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier la notification" : "Envoyer une notification"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Mettez à jour le contenu et le public ciblé."
                : "Rédigez un message et choisissez à qui l'envoyer."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitForm} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="n-title">Titre</Label>
              <Input
                id="n-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex : Maintenance planifiée"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="n-message">Message</Label>
              <Textarea
                id="n-message"
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Contenu de la notification..."
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label>Public ciblé</Label>
                <Select value={audience} onValueChange={(v) => setAudience(v as NotificationAudience)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Tous</SelectItem>
                    <SelectItem value="LEARNER">Apprenants</SelectItem>
                    <SelectItem value="TEACHER">Enseignants</SelectItem>
                    <SelectItem value="SUBADMIN">Sous-admins</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <Label>Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as AdminType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INFO">{typeLabels.INFO}</SelectItem>
                    <SelectItem value="SUCCESS">{typeLabels.SUCCESS}</SelectItem>
                    <SelectItem value="WARNING">{typeLabels.WARNING}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={busy}>
                {busy && <Spinner className="size-4" />}
                {editing ? (
                  "Enregistrer"
                ) : (
                  <>
                    <Send className="size-4" /> Envoyer
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
