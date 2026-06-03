"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Globe,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react"
import { adminUserApi, type AccountStatus, type Role, type User } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { AdminStatCard } from "@/components/admin/admin-stat-card"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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

const roleLabels: Record<Role, string> = {
  LEARNER: "Apprenant",
  TEACHER: "Enseignant",
  ADMIN: "Administrateur",
}

const statusLabels: Record<AccountStatus, string> = {
  ACTIVE: "Actif",
  PENDING: "En attente",
  SUSPENDED: "Suspendu",
}

const statusVariant: Record<AccountStatus, "default" | "secondary" | "outline" | "destructive"> = {
  ACTIVE: "default",
  PENDING: "secondary",
  SUSPENDED: "destructive",
}

const languageLabels: Record<string, string> = {
  fr: "Français",
  en: "English",
  ar: "العربية",
}

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

function formatDate(iso?: string) {
  return iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }) : "—"
}

type Filter = "ALL" | Role

export default function AdminUsersPage() {
  const { data, isLoading, mutate } = useSWR("admin-users", () => adminUserApi.list())

  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<Filter>("ALL")
  const [page, setPage] = useState(1)
  const perPage = 8

  // Create / edit dialog state
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [formName, setFormName] = useState("")
  const [formEmail, setFormEmail] = useState("")
  const [formRole, setFormRole] = useState<Role>("LEARNER")
  const [formStatus, setFormStatus] = useState<AccountStatus>("ACTIVE")
  const [busy, setBusy] = useState(false)

  // Detail view state
  const [viewing, setViewing] = useState<User | null>(null)

  const users = data ?? []

  const stats = useMemo(() => {
    return {
      total: users.length,
      pendingTeachers: users.filter((u) => u.role === "TEACHER" && u.status === "PENDING").length,
      teachers: users.filter((u) => u.role === "TEACHER").length,
      admins: users.filter((u) => u.role === "ADMIN").length,
    }
  }, [users])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users.filter((u) => {
      const matchesRole = filter === "ALL" || u.role === filter
      const matchesQuery = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      return matchesRole && matchesQuery
    })
  }, [users, filter, search])

  // Reset page when filters change
  useMemo(() => setPage(1), [filter, search])

  const totalPages = Math.ceil(filtered.length / perPage)
  const paginated = filtered.slice((page - 1) * perPage, page * perPage)

  function openCreate(role: Role = "LEARNER") {
    setEditing(null)
    setFormName("")
    setFormEmail("")
    setFormRole(role)
    setFormStatus(role === "TEACHER" ? "PENDING" : "ACTIVE")
    setDialogOpen(true)
  }

  function openEdit(u: User) {
    setViewing(null)
    setEditing(u)
    setFormName(u.name)
    setFormEmail(u.email)
    setFormRole(u.role)
    setFormStatus(u.status ?? "ACTIVE")
    setDialogOpen(true)
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault()
    if (!formName.trim() || !formEmail.trim()) return
    setBusy(true)
    try {
      if (editing) {
        await adminUserApi.update(editing.id, { name: formName, email: formEmail, role: formRole, status: formStatus })
        toast.success("Utilisateur mis à jour")
      } else {
        await adminUserApi.create({ name: formName, email: formEmail, role: formRole })
        toast.success(formRole === "ADMIN" ? "Sous-admin ajouté" : "Utilisateur ajouté")
      }
      setDialogOpen(false)
      mutate()
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  async function validateTeacher(id: string) {
    await adminUserApi.validateTeacher(id)
    toast.success("Compte enseignant validé")
    setViewing(null)
    mutate()
  }

  async function setStatus(u: User, status: AccountStatus) {
    await adminUserApi.update(u.id, { status })
    toast.success(status === "SUSPENDED" ? "Compte suspendu" : "Compte réactivé")
    setViewing((v) => (v ? { ...v, status } : v))
    mutate()
  }

  async function remove(u: User) {
    await adminUserApi.remove(u.id)
    toast.success(u.role === "ADMIN" ? "Sous-admin supprimé" : "Utilisateur supprimé")
    setViewing(null)
    mutate()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestion des utilisateurs"
        description="Consultez les profils, validez les enseignants et gérez les comptes."
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => openCreate("ADMIN")}>
              <ShieldCheck className="size-4" />
              Sous-admin
            </Button>
            <Button onClick={() => openCreate("LEARNER")}>
              <UserPlus className="size-4" />
              Ajouter
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard label="Utilisateurs" value={stats.total} icon={Users} />
        <AdminStatCard label="Enseignants" value={stats.teachers} icon={Users} />
        <AdminStatCard label="Admins" value={stats.admins} icon={ShieldCheck} />
        <AdminStatCard label="A valider" value={stats.pendingTeachers} icon={Check} hint="Comptes enseignant" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList>
            <TabsTrigger value="ALL">Tous</TabsTrigger>
            <TabsTrigger value="LEARNER">Apprenants</TabsTrigger>
            <TabsTrigger value="TEACHER">Enseignants</TabsTrigger>
            <TabsTrigger value="ADMIN">Admins</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher un utilisateur..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      ) : paginated.length === 0 ? (
        <Card className="flex h-64 items-center justify-center">
          <p className="text-sm text-muted-foreground">Aucun utilisateur trouvé.</p>
        </Card>
      ) : (
        <>
          {/* Card grid */}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {paginated.map((u) => {
              const status = u.status ?? "ACTIVE"
              const isPendingTeacher = u.role === "TEACHER" && status === "PENDING"
              return (
                <Card key={u.id} className="flex flex-col gap-4 p-5">
                  <div className="flex items-start gap-3">
                    <Avatar className="size-11">
                      {u.avatarUrl && <AvatarImage src={u.avatarUrl || "/placeholder.svg"} alt={u.name} />}
                      <AvatarFallback className="bg-secondary text-sm font-medium">{initials(u.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate font-medium">{u.name}</p>
                        {u.emailVerified && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="E-mail vérifié" />}
                      </div>
                      <p className="truncate text-sm text-muted-foreground">{u.email}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{roleLabels[u.role]}</Badge>
                    <Badge variant={statusVariant[status]}>{statusLabels[status]}</Badge>
                    <span className="ml-auto text-xs text-muted-foreground">Inscrit le {formatDate(u.createdAt)}</span>
                  </div>

                  <div className="flex items-center gap-1.5 border-t pt-3">
                    <Button size="sm" variant="ghost" onClick={() => setViewing(u)}>
                      <Eye className="size-4" />
                      Voir
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => openEdit(u)}>
                      <Pencil className="size-4" />
                      Modifier
                    </Button>
                    {isPendingTeacher && (
                      <Button size="sm" variant="outline" className="ml-auto" onClick={() => validateTeacher(u.id)}>
                        <Check className="size-4" />
                        Valider
                      </Button>
                    )}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="icon"
                          variant="ghost"
                          className={`text-destructive ${isPendingTeacher ? "" : "ml-auto"}`}
                          aria-label="Supprimer"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Supprimer {u.name} ?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Cette action est irréversible. Le compte et ses données seront supprimés.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annuler</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => remove(u)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Supprimer
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </Card>
              )
            })}
          </div>

          {/* Pagination */}
          {filtered.length > 0 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {(page - 1) * perPage + 1}-{Math.min(page * perPage, filtered.length)} sur {filtered.length}
              </p>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft className="size-4" />
                  Precedent
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {page} / {totalPages}
                </span>
                <Button size="sm" variant="outline" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
                  Suivant
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Detail view dialog */}
      <Dialog open={!!viewing} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="sm:max-w-md">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle>Profil de l&apos;utilisateur</DialogTitle>
                <DialogDescription>Informations détaillées du compte.</DialogDescription>
              </DialogHeader>

              <div className="flex flex-col gap-5">
                <div className="flex items-center gap-4">
                  <Avatar className="size-16">
                    {viewing.avatarUrl && <AvatarImage src={viewing.avatarUrl || "/placeholder.svg"} alt={viewing.name} />}
                    <AvatarFallback className="bg-secondary text-lg font-medium">{initials(viewing.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold">{viewing.name}</p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      <Badge variant="outline">{roleLabels[viewing.role]}</Badge>
                      <Badge variant={statusVariant[viewing.status ?? "ACTIVE"]}>
                        {statusLabels[viewing.status ?? "ACTIVE"]}
                      </Badge>
                    </div>
                  </div>
                </div>

                {viewing.bio && <p className="text-sm leading-relaxed text-muted-foreground">{viewing.bio}</p>}

                <dl className="grid gap-3 rounded-lg border p-4 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="size-4" /> E-mail
                    </dt>
                    <dd className="flex items-center gap-1.5 truncate font-medium">
                      {viewing.email}
                      {viewing.emailVerified && <BadgeCheck className="size-4 text-primary" aria-label="Vérifié" />}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="size-4" /> Téléphone
                    </dt>
                    <dd className="flex items-center gap-1.5 font-medium">
                      {viewing.phone || "—"}
                      {viewing.phone && viewing.phoneVerified && (
                        <BadgeCheck className="size-4 text-primary" aria-label="Vérifié" />
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-muted-foreground">
                      <Globe className="size-4" /> Langue
                    </dt>
                    <dd className="font-medium">{viewing.language ? languageLabels[viewing.language] ?? viewing.language : "—"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-muted-foreground">
                      <UserPlus className="size-4" /> Inscription
                    </dt>
                    <dd className="font-medium">{formatDate(viewing.createdAt)}</dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-2">
                  {viewing.role === "TEACHER" && viewing.status === "PENDING" && (
                    <Button size="sm" onClick={() => validateTeacher(viewing.id)}>
                      <Check className="size-4" />
                      Valider l&apos;enseignant
                    </Button>
                  )}
                  {viewing.status !== "SUSPENDED" ? (
                    <Button size="sm" variant="outline" onClick={() => setStatus(viewing, "SUSPENDED")}>
                      <X className="size-4" />
                      Suspendre
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setStatus(viewing, "ACTIVE")}>
                      <Check className="size-4" />
                      Réactiver
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => openEdit(viewing)}>
                    <Pencil className="size-4" />
                    Modifier
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Create / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier l'utilisateur" : "Ajouter un utilisateur"}</DialogTitle>
            <DialogDescription>
              {editing ? "Mettez à jour les informations du compte." : "Créez un nouveau compte sur la plateforme."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitForm} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="u-name">Nom complet</Label>
              <Input id="u-name" required value={formName} onChange={(e) => setFormName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="u-email">Adresse e-mail</Label>
              <Input id="u-email" type="email" required value={formEmail} onChange={(e) => setFormEmail(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label>Rôle</Label>
                <Select value={formRole} onValueChange={(v) => setFormRole(v as Role)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LEARNER">Apprenant</SelectItem>
                    <SelectItem value="TEACHER">Enseignant</SelectItem>
                    <SelectItem value="ADMIN">Administrateur</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {editing && (
                <div className="flex flex-col gap-2">
                  <Label>Statut</Label>
                  <Select value={formStatus} onValueChange={(v) => setFormStatus(v as AccountStatus)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Actif</SelectItem>
                      <SelectItem value="PENDING">En attente</SelectItem>
                      <SelectItem value="SUSPENDED">Suspendu</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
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
                    <Plus className="size-4" /> Ajouter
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
