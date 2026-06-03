"use client"

import { useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import useSWR from "swr"
import { toast } from "sonner"
import { BookOpen, Check, ChevronLeft, ChevronRight, Clock, Eye, ImagePlus, Pencil, Plus, Search, Star, Trash2, Users, X } from "lucide-react"
import { courseApi, type Course, type CourseStatus } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const statusVariant: Record<CourseStatus, "default" | "secondary" | "outline" | "destructive"> = {
  PUBLISHED: "default",
  SUBMITTED: "secondary",
  DRAFT: "outline",
  ARCHIVED: "outline",
  REJECTED: "destructive",
}

const statusLabels: Record<CourseStatus, string> = {
  PUBLISHED: "Publie",
  SUBMITTED: "Soumis",
  DRAFT: "Brouillon",
  ARCHIVED: "Archive",
  REJECTED: "Rejeté",
}

const levelLabels: Record<string, string> = {
  BEGINNER: "Debutant",
  INTERMEDIATE: "Intermediaire",
  ADVANCED: "Avance",
}

type StatusFilter = "ALL" | CourseStatus

type CourseForm = {
  title: string
  description: string
  teacher: string
  teacherId?: string
  categoryId: string
  subCategoryId: string
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED"
  status: CourseStatus
  durationHours: number
  tags: string
  thumbnailUrl?: string
}

const emptyForm: CourseForm = {
  title: "",
  description: "",
  teacher: "",
  teacherId: undefined,
  categoryId: "",
  subCategoryId: "",
  level: "BEGINNER",
  status: "DRAFT",
  durationHours: 0,
  tags: "",
  thumbnailUrl: undefined,
}

export default function AdminCoursesPage() {
  const router = useRouter()
  const { data, isLoading, mutate } = useSWR("admin-courses", () => courseApi.listAdminCourses())
  const { data: categories } = useSWR("admin-categories", () => courseApi.listAdminCategories())
  const { data: subCategories } = useSWR("admin-subcategories", () => courseApi.listAdminSubCategories())

  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<StatusFilter>("ALL")
  const [page, setPage] = useState(1)
  const perPage = 10

  // Dialog states
  const [showCreate, setShowCreate] = useState(false)
  const [editCourse, setEditCourse] = useState<Course | null>(null)
  const [viewCourse, setViewCourse] = useState<Course | null>(null)
  const [form, setForm] = useState<CourseForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const thumbInputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (data ?? []).filter((c) => {
      const matchesStatus = filter === "ALL" || c.status === filter
      const matchesQuery = !q || c.title.toLowerCase().includes(q) || c.teacher.toLowerCase().includes(q)
      return matchesStatus && matchesQuery
    })
  }, [data, filter, search])

  // Reset page when filters change
  useMemo(() => setPage(1), [filter, search])

  const totalPages = Math.ceil(filtered.length / perPage)
  const paginated = filtered.slice((page - 1) * perPage, page * perPage)

  // Filter subcategories by selected category
  const filteredSubCategories = useMemo(() => {
    if (!form.categoryId) return []
    return (subCategories ?? []).filter((s) => s.categoryId === form.categoryId)
  }, [subCategories, form.categoryId])

  function openCreate() {
    setForm(emptyForm)
    setShowCreate(true)
  }

  function openEdit(course: Course) {
    setForm({
      title: course.title,
      description: course.description,
      teacher: course.teacher,
      teacherId: course.teacherId,
      categoryId: course.categoryId ?? "",
      subCategoryId: course.subCategoryId ?? "",
      level: course.level,
      status: course.status,
      durationHours: course.durationHours,
      tags: course.tags?.join(", ") ?? "",
      thumbnailUrl: course.thumbnailUrl,
    })
    setEditCourse(course)
  }

  function onThumbChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Veuillez choisir un fichier image")
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("L'image ne doit pas dépasser 2 Mo")
      return
    }
    const reader = new FileReader()
    reader.onload = () => setForm((f) => ({ ...f, thumbnailUrl: reader.result as string }))
    reader.readAsDataURL(file)
  }

  async function handleSave() {
    setSaving(true)
    try {
      const payload: Partial<Course> = {
        title: form.title,
        description: form.description,
        teacher: form.teacher,
        teacherId: form.teacher,
        categoryId: form.categoryId || undefined,
        subCategoryId: form.subCategoryId || undefined,
        level: form.level,
        status: form.status,
        durationHours: form.durationHours,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        thumbnailUrl: form.thumbnailUrl,
      }

      if (editCourse) {
        await courseApi.adminUpdateCourse(editCourse.id, payload)
        toast.success("Cours mis a jour")
        setEditCourse(null)
      } else {
        await courseApi.adminCreateCourse(payload)
        toast.success("Cours cree")
        setShowCreate(false)
      }
      mutate()
    } catch {
      toast.error("Erreur lors de l'enregistrement")
    } finally {
      setSaving(false)
    }
  }

  async function approve(id: string) {
    await courseApi.approveCourse(id)
    toast.success("Cours approuve et publie")
    mutate()
  }

  async function reject(id: string) {
    await courseApi.rejectCourse(id)
    toast.success("Modifications refusees - renvoye en brouillon")
    mutate()
  }

  async function remove(id: string) {
    await courseApi.adminDeleteCourse(id)
    toast.success("Cours supprime")
    mutate()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Gestion des cours" description="Creez, modifiez ou supprimez les cours de la plateforme." action={
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          Nouveau cours
        </Button>
      } />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as StatusFilter)}>
          <TabsList className="flex-wrap">
            <TabsTrigger value="ALL">Tous</TabsTrigger>
            <TabsTrigger value="SUBMITTED">Soumis</TabsTrigger>
            <TabsTrigger value="PUBLISHED">Publies</TabsTrigger>
            <TabsTrigger value="DRAFT">Brouillons</TabsTrigger>
            <TabsTrigger value="ARCHIVED">Archives</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Rechercher un cours..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      ) : (
        <>
          {paginated.length === 0 ? (
            <Card className="flex h-64 items-center justify-center border-2 border-dashed">
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <BookOpen className="size-10" />
                <p className="text-sm">Aucun cours trouve.</p>
              </div>
            </Card>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {paginated.map((course) => (
                <div
                  key={course.id}
                  className="group relative flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm transition-all hover:shadow-lg hover:-translate-y-0.5"
                >
                  {/* Banner with overlay gradient */}
                  <div className="relative h-36 overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500">
                      {course.thumbnailUrl && (
                        <Image src={course.thumbnailUrl || "/placeholder.svg"} alt="" fill className="object-cover opacity-40" unoptimized />
                      )}
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-r from-white/5 to-transparent" />
                    <Badge
                      variant={statusVariant[course.status]}
                      className="absolute right-3 top-3 border-0 shadow-lg"
                    >
                      {statusLabels[course.status]}
                    </Badge>
                    <Badge
                      variant="secondary"
                      className="absolute left-3 top-3 border-0 bg-white/20 text-white backdrop-blur-sm hover:bg-white/30"
                    >
                      {levelLabels[course.level]}
                    </Badge>
                    <div className="absolute bottom-3 left-3 right-3">
                      <button
                        onClick={() => router.push(`/admin/courses/${course.id}`)}
                        className="text-left text-base font-bold leading-tight text-white drop-shadow-sm transition-colors hover:text-white/80 line-clamp-2"
                      >
                        {course.title}
                      </button>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {course.teacher.charAt(0).toUpperCase()}
                      </div>
                      <span className="truncate font-medium text-foreground/80">{course.teacher}</span>
                      {course.category && (
                        <>
                          <span className="text-muted-foreground/40">·</span>
                          <span className="truncate text-xs">{course.category}</span>
                        </>
                      )}
                    </div>

                    {course.description && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {course.description}
                      </p>
                    )}

                    {/* Tags */}
                    {course.tags && course.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {course.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="rounded-md bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
                            {tag}
                          </span>
                        ))}
                        {course.tags.length > 3 && (
                          <span className="text-[10px] text-muted-foreground">+{course.tags.length - 3}</span>
                        )}
                      </div>
                    )}

                    {/* Stats */}
                    <div className="mt-auto grid grid-cols-4 gap-2 rounded-lg bg-muted/50 p-2.5 text-xs">
                      <div className="flex flex-col items-center gap-0.5">
                        <Star className="size-3.5 text-amber-400" />
                        <span className="font-semibold text-foreground">{course.rating > 0 ? course.rating.toFixed(1) : "-"}</span>
                      </div>
                      <div className="flex flex-col items-center gap-0.5">
                        <Users className="size-3.5 text-blue-400" />
                        <span className="font-semibold text-foreground">{course.studentsCount}</span>
                      </div>
                      <div className="flex flex-col items-center gap-0.5">
                        <BookOpen className="size-3.5 text-emerald-400" />
                        <span className="font-semibold text-foreground">{course.lessonsCount}</span>
                      </div>
                      <div className="flex flex-col items-center gap-0.5">
                        <Clock className="size-3.5 text-orange-400" />
                        <span className="font-semibold text-foreground">{course.durationHours}h</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between border-t bg-muted/20 px-3 py-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/60">
                      {course.id?.slice(0, 8) ?? ""}
                    </span>
                    <div className="flex items-center gap-0.5">
                      <Button size="icon" variant="ghost" className="size-8 hover:bg-primary/10 hover:text-primary" onClick={() => router.push(`/admin/courses/${course.id}`)} aria-label="Consulter et editer">
                        <Eye className="size-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="size-8 hover:bg-primary/10 hover:text-primary" onClick={() => openEdit(course)} aria-label="Modifier les infos">
                        <Pencil className="size-3.5" />
                      </Button>
                      {course.status === "SUBMITTED" && (
                        <>
                          <div className="mx-1 h-4 w-px bg-border" />
                          <Button size="icon" variant="ghost" className="size-8 hover:bg-green-100 hover:text-green-700" onClick={() => approve(course.id)} aria-label="Accepter">
                            <Check className="size-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="size-8 hover:bg-red-100 hover:text-red-700" onClick={() => reject(course.id)} aria-label="Refuser">
                            <X className="size-3.5" />
                          </Button>
                        </>
                      )}
                      <div className="mx-1 h-4 w-px bg-border" />
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="icon" variant="ghost" className="size-8 text-muted-foreground hover:bg-red-100 hover:text-red-700" aria-label="Supprimer">
                            <Trash2 className="size-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Supprimer ce cours ?</AlertDialogTitle>
                            <AlertDialogDescription>
                              {`"${course.title}" sera definitivement supprime. Cette action est irreversible.`}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Annuler</AlertDialogCancel>
                            <AlertDialogAction onClick={() => remove(course.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                              Supprimer
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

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

      {/* Create / Edit Dialog */}
      <Dialog open={showCreate || !!editCourse} onOpenChange={(open) => { if (!open) { setShowCreate(false); setEditCourse(null) } }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editCourse ? "Modifier le cours" : "Nouveau cours"}</DialogTitle>
            <DialogDescription>
              {editCourse ? "Modifiez les informations du cours." : "Remplissez les informations pour creer un nouveau cours."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Titre *</Label>
              <Input id="title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex: Introduction a React" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description du cours..." rows={3} />
            </div>
            <div className="grid gap-2">
              <Label>Photo du cours</Label>
              <input ref={thumbInputRef} type="file" accept="image/*" className="hidden" onChange={onThumbChange} />
              {form.thumbnailUrl ? (
                <div className="relative overflow-hidden rounded-md border">
                  <Image src={form.thumbnailUrl || "/placeholder.svg"} alt="Apercu du cours" width={400} height={200} className="h-36 w-full object-cover" unoptimized />
                  <div className="absolute right-2 top-2 flex gap-2">
                    <Button type="button" size="sm" variant="secondary" onClick={() => thumbInputRef.current?.click()}>
                      <ImagePlus className="size-4" /> Changer
                    </Button>
                    <Button type="button" size="icon" variant="secondary" aria-label="Retirer la photo" onClick={() => setForm((f) => ({ ...f, thumbnailUrl: undefined }))}>
                      <X className="size-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => thumbInputRef.current?.click()} className="flex h-36 w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed text-muted-foreground transition-colors hover:border-primary hover:text-primary">
                  <ImagePlus className="size-6" />
                  <span className="text-sm">Ajouter une photo de couverture</span>
                </button>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="teacher">Enseignant *</Label>
              <Input id="teacher" value={form.teacher} onChange={(e) => setForm({ ...form, teacher: e.target.value })} placeholder="Nom de l'enseignant" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Categorie</Label>
                <Select value={form.categoryId} onValueChange={(v) => setForm({ ...form, categoryId: v, subCategoryId: "" })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(categories ?? []).map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Sous-categorie</Label>
                <Select value={form.subCategoryId} onValueChange={(v) => setForm({ ...form, subCategoryId: v })} disabled={!form.categoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir..." />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredSubCategories.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Niveau</Label>
                <Select value={form.level} onValueChange={(v) => setForm({ ...form, level: v as CourseForm["level"] })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BEGINNER">Debutant</SelectItem>
                    <SelectItem value="INTERMEDIATE">Intermediaire</SelectItem>
                    <SelectItem value="ADVANCED">Avance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Statut</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as CourseStatus })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">Brouillon</SelectItem>
                    <SelectItem value="SUBMITTED">Soumis</SelectItem>
                    <SelectItem value="PUBLISHED">Publie</SelectItem>
                    <SelectItem value="ARCHIVED">Archive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="duration">Duree (heures)</Label>
                <Input id="duration" type="number" min={0} value={form.durationHours} onChange={(e) => setForm({ ...form, durationHours: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="tags">Tags (separes par virgule)</Label>
                <Input id="tags" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="React, JavaScript, Frontend" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowCreate(false); setEditCourse(null) }}>Annuler</Button>
            <Button onClick={handleSave} disabled={saving || !form.title.trim() || !form.teacher.trim()}>
              {saving && <Spinner className="size-4" />}
              {editCourse ? "Enregistrer" : "Creer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={!!viewCourse} onOpenChange={(open) => { if (!open) setViewCourse(null) }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{viewCourse?.title}</DialogTitle>
            <DialogDescription>Details du cours</DialogDescription>
          </DialogHeader>
          {viewCourse && (
            <div className="space-y-4 py-4">
              <div className="flex flex-wrap gap-2">
                <Badge variant={statusVariant[viewCourse.status]}>{statusLabels[viewCourse.status]}</Badge>
                <Badge variant="outline">{levelLabels[viewCourse.level]}</Badge>
                {viewCourse.category && <Badge variant="outline">{viewCourse.category}</Badge>}
              </div>
              <div className="grid gap-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Enseignant</span>
                  <span className="font-medium">{viewCourse.teacher}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Etudiants inscrits</span>
                  <span className="font-medium">{viewCourse.studentsCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Lecons</span>
                  <span className="font-medium">{viewCourse.lessonsCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Duree</span>
                  <span className="font-medium">{viewCourse.durationHours}h</span>
                </div>
                {viewCourse.rating > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Note moyenne</span>
                    <span className="font-medium">{viewCourse.rating}/5</span>
                  </div>
                )}
              </div>
              {viewCourse.description && (
                <div>
                  <p className="mb-1 text-sm font-medium">Description</p>
                  <p className="text-sm text-muted-foreground">{viewCourse.description}</p>
                </div>
              )}
              {viewCourse.tags && viewCourse.tags.length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-medium">Tags</p>
                  <div className="flex flex-wrap gap-1">
                    {viewCourse.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewCourse(null)}>Fermer</Button>
            <Button onClick={() => { if (viewCourse) { openEdit(viewCourse); setViewCourse(null) } }}>
              <Pencil className="size-4" />
              Modifier
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
