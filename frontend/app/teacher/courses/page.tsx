"use client"

import { useMemo, useRef, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import useSWR from "swr"
import { Archive, BookOpen, GraduationCap, ImagePlus, MoreVertical, Pencil, Plus, Send, Settings2, Trash2, Users, X } from "lucide-react"
import { toast } from "sonner"
import { courseApi, type Course } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { Pagination } from "@/components/pagination"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const statusLabels: Record<Course["status"], string> = {
  DRAFT: "Brouillon",
  SUBMITTED: "En attente",
  PUBLISHED: "Publié",
  ARCHIVED: "Archivé",
  REJECTED: "Rejeté",
}
const statusVariant: Record<Course["status"], "default" | "secondary" | "outline"> = {
  DRAFT: "outline",
  SUBMITTED: "secondary",
  PUBLISHED: "default",
  ARCHIVED: "outline",
  REJECTED: "destructive",
}
const statusDot: Record<Course["status"], string> = {
  DRAFT: "bg-muted-foreground/40",
  SUBMITTED: "bg-amber-400",
  PUBLISHED: "bg-emerald-500",
  ARCHIVED: "bg-muted-foreground/30",
  REJECTED: "bg-red-500",
}
const levelLabels: Record<Course["level"], string> = {
  BEGINNER: "Débutant",
  INTERMEDIATE: "Intermédiaire",
  ADVANCED: "Avancé",
}

type Draft = { title: string; description: string; level: Course["level"]; categoryId: string; subCategoryId: string; price: number; durationHours: number; tags: string; thumbnailUrl?: string }
const emptyDraft: Draft = { title: "", description: "", level: "BEGINNER", categoryId: "", subCategoryId: "", price: 0, durationHours: 0, tags: "", thumbnailUrl: undefined }

export default function TeacherCoursesPage() {
  const [page, setPage] = useState(0)
  const { data, isLoading, mutate } = useSWR(["teacher-courses", page], () => courseApi.listTeacherCourses(page))
  const { data: categories } = useSWR("categories", () => courseApi.listCategories())
  const { data: subCategories } = useSWR("subcategories", () => courseApi.listSubCategories())
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Course | null>(null)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [saving, setSaving] = useState(false)
  const thumbInputRef = useRef<HTMLInputElement>(null)

  function openCreate() {
    setEditing(null)
    setDraft(emptyDraft)
    setOpen(true)
  }
  function openEdit(course: Course) {
    setEditing(course)
    setDraft({ title: course.title, description: course.description, level: course.level, categoryId: course.categoryId ?? "", subCategoryId: course.subCategoryId ?? "", price: course.price ?? 0, durationHours: course.durationHours, tags: course.tags?.join(", ") ?? "", thumbnailUrl: course.thumbnailUrl })
    setOpen(true)
  }

  function onThumbChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Veuillez choisir un fichier image")
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("L'image ne doit pas dépasser 10 Mo")
      return
    }
    setSaving(true)
    courseApi.uploadThumbnail(file)
      .then((url) => setDraft((d) => ({ ...d, thumbnailUrl: url })))
      .catch(() => toast.error("Échec de l'envoi de l'image"))
      .finally(() => setSaving(false))
  }

  const filteredSubCategories = useMemo(() => {
    if (!draft.categoryId) return []
    return (subCategories ?? []).filter((s) => s.categoryId === draft.categoryId)
  }, [subCategories, draft.categoryId])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...draft,
        tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean),
        subCategoryId: draft.subCategoryId || undefined,
      }
      if (editing) {
        await courseApi.updateCourse(editing.id, payload)
        toast.success("Cours mis à jour")
      } else {
        await courseApi.createCourse(payload)
        toast.success("Cours créé")
      }
      setOpen(false)
      mutate()
    } catch {
      toast.error("Échec de l'enregistrement")
    } finally {
      setSaving(false)
    }
  }

  async function act(fn: () => Promise<unknown>, msg: string) {
    try {
      await fn()
      toast.success(msg)
      mutate()
    } catch {
      toast.error("Action impossible")
    }
  }

  const courses = data?.content ?? []
  const totalPages = data?.totalPages ?? 1

  return (
    <div>
      <PageHeader
        title="Mes cours"
        description="Créez et gérez vos cours."
        action={
          <Button onClick={openCreate}>
            <Plus className="size-4" /> Nouveau cours
          </Button>
        }
      />

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Spinner className="size-6 text-primary" />
        </div>
      ) : courses.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <BookOpen className="size-6 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium">Aucun cours pour le moment</p>
              <p className="text-sm text-muted-foreground">Créez votre premier cours pour commencer à enseigner.</p>
            </div>
            <Button onClick={openCreate}>
              <Plus className="size-4" /> Nouveau cours
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {courses.map((course) => (
            <Card
              key={course.id}
              className="group overflow-hidden border-border/60 bg-card shadow-sm transition-all hover:shadow-md"
            >
              <div className="flex flex-col sm:flex-row">
                {/* Thumbnail */}
                <div className="relative h-36 w-full shrink-0 overflow-hidden bg-muted sm:h-auto sm:w-44">
                  {course.thumbnailUrl ? (
                    <Image
                      src={course.thumbnailUrl || "/placeholder.svg"}
                      alt={course.title}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <BookOpen className="size-10 text-muted-foreground/30" />
                    </div>
                  )}
                  <div className="absolute left-2 top-2">
                    <span className={`inline-block size-2.5 rounded-full shadow-sm ${statusDot[course.status]}`} />
                  </div>
                </div>

                {/* Content */}
                <CardContent className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/teacher/courses/${course.id}`}
                        className="line-clamp-1 text-base font-semibold leading-tight hover:text-primary"
                      >
                        {course.title}
                      </Link>
                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground/80">
                        {course.description}
                      </p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost" className="size-8 shrink-0 text-muted-foreground/60 hover:text-foreground" aria-label="Actions">
                          <MoreVertical className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem onClick={() => openEdit(course)} className="gap-2">
                          <Pencil className="size-4" /> Modifier
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => act(() => courseApi.submitCourse(course.id), "Cours soumis pour validation")} className="gap-2">
                          <Send className="size-4" /> Soumettre
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => act(() => courseApi.archiveCourse(course.id), "Cours archivé")} className="gap-2">
                          <Archive className="size-4" /> Archiver
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => act(() => courseApi.deleteCourse(course.id), "Cours supprimé")}
                          className="gap-2"
                        >
                          <Trash2 className="size-4" /> Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={statusVariant[course.status]} className="text-[11px] leading-none">
                      {statusLabels[course.status]}
                    </Badge>
                    <Badge variant="outline" className="gap-1 text-[11px] font-normal text-muted-foreground/70">
                      <GraduationCap className="size-3" /> {levelLabels[course.level]}
                    </Badge>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/40 pt-3">
                    <div className="flex items-center gap-3 text-xs text-muted-foreground/60">
                      <span className="flex items-center gap-1">
                        <Users className="size-3.5" /> {course.studentsCount}
                      </span>
                      <span className="flex items-center gap-1">
                        <BookOpen className="size-3.5" /> {course.lessonsCount} leçon{course.lessonsCount > 1 ? "s" : ""}
                      </span>
                    </div>
                    <Button size="sm" variant="outline" asChild className="h-8 gap-1.5 text-xs">
                      <Link href={`/teacher/courses/${course.id}`}>
                        <Settings2 className="size-3.5" /> Gérer
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </div>
            </Card>
          ))}
        </div>
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={save}>
            <DialogHeader>
              <DialogTitle>{editing ? "Modifier le cours" : "Nouveau cours"}</DialogTitle>
              <DialogDescription>Renseignez les informations du cours.</DialogDescription>
            </DialogHeader>
            <div className="my-4 flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="title">Titre</Label>
                <Input id="title" required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="desc">Description</Label>
                <Textarea id="desc" required value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Photo du cours</Label>
                <input
                  ref={thumbInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={onThumbChange}
                />
                {draft.thumbnailUrl ? (
                  <div className="relative overflow-hidden rounded-md border">
                    <Image
                      src={draft.thumbnailUrl || "/placeholder.svg"}
                      alt="Aperçu du cours"
                      width={400}
                      height={200}
                      className="h-36 w-full object-cover"
                      unoptimized
                    />
                    <div className="absolute right-2 top-2 flex gap-2">
                      <Button type="button" size="sm" variant="secondary" onClick={() => thumbInputRef.current?.click()}>
                        <ImagePlus className="size-4" /> Changer
                      </Button>
                      <Button type="button" size="icon" variant="secondary" aria-label="Retirer la photo" onClick={() => setDraft((d) => ({ ...d, thumbnailUrl: undefined }))}>
                        <X className="size-4" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => thumbInputRef.current?.click()}
                    className="flex h-36 w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    <ImagePlus className="size-6" />
                    <span className="text-sm">Ajouter une photo de couverture</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <Label>Niveau</Label>
                  <Select value={draft.level} onValueChange={(v) => setDraft({ ...draft, level: v as Course["level"] })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BEGINNER">Débutant</SelectItem>
                      <SelectItem value="INTERMEDIATE">Intermédiaire</SelectItem>
                      <SelectItem value="ADVANCED">Avancé</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label>Catégorie</Label>
                  <Select value={draft.categoryId} onValueChange={(v) => setDraft({ ...draft, categoryId: v, subCategoryId: "" })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir" />
                    </SelectTrigger>
                    <SelectContent>
                      {(categories ?? []).map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <Label>Sous-catégorie</Label>
                  <Select value={draft.subCategoryId} onValueChange={(v) => setDraft({ ...draft, subCategoryId: v })} disabled={!draft.categoryId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredSubCategories.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="price">Prix (€)</Label>
                  <Input id="price" type="number" min={0} step={0.01} value={draft.price} onChange={(e) => setDraft({ ...draft, price: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="duration">Durée (heures)</Label>
                  <Input id="duration" type="number" min={0} value={draft.durationHours} onChange={(e) => setDraft({ ...draft, durationHours: parseInt(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="tags">Tags (séparés par virgule)</Label>
                <Input id="tags" value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} placeholder="React, JavaScript, Frontend" />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={saving}>
                {saving && <Spinner className="size-4" />}
                {editing ? "Enregistrer" : "Créer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
