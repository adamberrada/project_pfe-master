"use client"

import { useEffect, useState } from "react"
import useSWR from "swr"
import {
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  ListChecks,
  ListPlus,
  ListTree,
  Pencil,
  Play,
  Plus,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { courseApi, quizApi, type Course, type Lesson, type Quiz } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Spinner } from "@/components/ui/spinner"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

/**
 * Shared course content editor (chapters, lessons, quizzes).
 * Reused by the teacher "Gérer le cours" page and the admin course detail page,
 * so an admin can edit a course exactly like a teacher.
 */
export function CourseContentEditor({
  courseId,
  scope = "teacher",
}: {
  courseId: string
  /** public = catalogue ; teacher/admin = édition (inclut brouillons) */
  scope?: "teacher" | "admin"
}) {
  const { data: outline, mutate: mutateOutline } = useSWR(["outline", courseId, scope], () =>
    courseApi.getCourseOutline(courseId, scope),
  )

  const [tab, setTab] = useState("content")
  const [quizChapterId, setQuizChapterId] = useState<string>("")

  useEffect(() => {
    setQuizChapterId("")
    setTab("content")
  }, [courseId])

  function manageQuizForChapter(chapterId: string) {
    setQuizChapterId(chapterId)
    setTab("quizzes")
  }

  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        <TabsTrigger value="content">Programme</TabsTrigger>
        <TabsTrigger value="quizzes">Quiz</TabsTrigger>
      </TabsList>
      <TabsContent value="content" className="mt-4">
        <ContentTab courseId={courseId} chapters={outline ?? []} refresh={() => mutateOutline()} onManageQuiz={manageQuizForChapter} scope={scope} />
      </TabsContent>
      <TabsContent value="quizzes" className="mt-4">
        <QuizzesTab courseId={courseId} chapters={outline ?? []} initialChapterId={quizChapterId} scope={scope} />
      </TabsContent>
    </Tabs>
  )
}

type LessonType = "VIDEO" | "TEXT" | "PDF"
type LessonDraft = {
  chapterId: string
  lessonId?: string
  title: string
  durationMin: string
  type: LessonType
  /** URL from file upload (takes precedence over `url`) */
  uploadedUrl: string
  /** Manual/external URL fallback */
  url: string
  content: string
}

function ContentTab({ courseId, chapters, refresh, onManageQuiz, scope = "teacher" }: { courseId: string; chapters: NonNullable<Course["chapters"]>; refresh: () => void; onManageQuiz: (chapterId: string) => void; scope?: "teacher" | "admin" }) {
  const [chapterTitle, setChapterTitle] = useState("")
  const [lessonDraft, setLessonDraft] = useState<LessonDraft | null>(null)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)

  // Inline chapter rename
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null)
  const [editingChapterTitle, setEditingChapterTitle] = useState("")
  // Track which lesson is currently being reordered (to disable buttons)
  const [reordering, setReordering] = useState(false)

  async function addChapter(e: React.FormEvent) {
    e.preventDefault()
    if (!chapterTitle.trim()) return
    setBusy(true)
    try {
      if (scope === "admin") {
        await courseApi.adminCreateChapter(courseId, { title: chapterTitle })
      } else {
        await courseApi.createChapter(courseId, { title: chapterTitle })
      }
      toast.success("Chapitre ajouté")
      setChapterTitle("")
      refresh()
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  function startRenameChapter(chapterId: string, title: string) {
    setEditingChapterId(chapterId)
    setEditingChapterTitle(title)
  }

  async function saveChapterTitle(chapterId: string) {
    const title = editingChapterTitle.trim()
    if (!title) {
      setEditingChapterId(null)
      return
    }
    try {
      if (scope === "admin") {
        await courseApi.adminUpdateChapter(courseId, chapterId, { title })
      } else {
        await courseApi.updateChapter(courseId, chapterId, { title })
      }
      toast.success("Chapitre renommé")
      setEditingChapterId(null)
      refresh()
    } catch {
      toast.error("Action impossible")
    }
  }

  async function deleteChapter(chapterId: string) {
    try {
      if (scope === "admin") {
        await courseApi.adminDeleteChapter(courseId, chapterId)
      } else {
        await courseApi.deleteChapter(courseId, chapterId)
      }
      toast.success("Chapitre supprimé")
      refresh()
    } catch {
      toast.error("Action impossible")
    }
  }

  async function moveLesson(chapter: NonNullable<Course["chapters"]>[number], index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= chapter.lessons.length) return
    const ordered = [...chapter.lessons]
    const [moved] = ordered.splice(index, 1)
    ordered.splice(target, 0, moved)
    setReordering(true)
    try {
      if (scope === "admin") {
        await courseApi.adminReorderLessons(courseId, chapter.id, ordered.map((l) => l.id))
      } else {
        await courseApi.reorderLessons(courseId, chapter.id, ordered.map((l) => l.id))
      }
      toast.success("Leçons réordonnées")
      refresh()
    } catch {
      toast.error("Réorganisation impossible")
    } finally {
      setReordering(false)
    }
  }

  function openCreateLesson(chapterId: string) {
    setLessonDraft({ chapterId, title: "", durationMin: "10", type: "VIDEO", uploadedUrl: "", url: "", content: "" })
  }

  function openEditLesson(chapterId: string, lesson: Lesson) {
    setLessonDraft({
      chapterId,
      lessonId: lesson.id,
      title: lesson.title,
      durationMin: String(lesson.durationMin ?? 10),
      type: (lesson.type as LessonType) ?? "VIDEO",
      uploadedUrl: "",
      url: lesson.url ?? "",
      content: lesson.content ?? "",
    })
  }

  async function saveLesson(e: React.FormEvent) {
    e.preventDefault()
    if (!lessonDraft) return
    setBusy(true)
    const finalUrl = lessonDraft.uploadedUrl || lessonDraft.url
    const payload = {
      title: lessonDraft.title,
      durationMin: Number(lessonDraft.durationMin) || 10,
      type: lessonDraft.type,
      url: lessonDraft.type === "TEXT" ? "" : finalUrl,
      content: lessonDraft.type === "TEXT" ? lessonDraft.content : "",
    }
    try {
      if (lessonDraft.lessonId) {
        if (scope === "admin") {
          await courseApi.adminUpdateLesson(courseId, lessonDraft.chapterId, lessonDraft.lessonId, payload)
        } else {
          await courseApi.updateLesson(courseId, lessonDraft.chapterId, lessonDraft.lessonId, payload)
        }
        toast.success("Leçon mise à jour")
      } else {
        if (scope === "admin") {
          await courseApi.adminCreateLesson(courseId, lessonDraft.chapterId, payload)
        } else {
          await courseApi.createLesson(courseId, lessonDraft.chapterId, payload)
        }
        toast.success("Leçon ajoutée")
      }
      setLessonDraft(null)
      refresh()
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  async function deleteLesson(chapterId: string, lessonId: string) {
    try {
      if (scope === "admin") {
        await courseApi.adminDeleteLesson(courseId, chapterId, lessonId)
      } else {
        await courseApi.deleteLesson(courseId, chapterId, lessonId)
      }
      toast.success("Leçon supprimée")
      refresh()
    } catch {
      toast.error("Action impossible")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Add chapter card */}
      <Card className="overflow-hidden border-border/60 shadow-sm">
        <CardHeader className="border-b border-border/40 bg-secondary/20 pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <ListTree className="size-4 text-primary" /> Ajouter un chapitre
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <form onSubmit={addChapter} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Label htmlFor="chapter" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Titre du chapitre
              </Label>
              <Input
                id="chapter"
                placeholder="ex: Introduction à Java"
                value={chapterTitle}
                onChange={(e) => setChapterTitle(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={busy}>
              <Plus className="size-4" /> Ajouter
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Chapter list */}
      {chapters.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border/60 py-12 text-center">
          <ListTree className="size-10 text-muted-foreground/40" />
          <div>
            <p className="font-medium">Aucun chapitre</p>
            <p className="text-sm text-muted-foreground">Ajoutez un chapitre pour commencer à structurer votre cours.</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground/60">
            {chapters.length} chapitre{chapters.length > 1 ? "s" : ""}
          </p>
          <Accordion type="multiple" className="flex flex-col gap-3">
            {chapters.map((chapter, ci) => (
              <AccordionItem
                key={chapter.id}
                value={chapter.id}
                className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm"
              >
                <div className="flex items-center gap-2 border-b border-border/40 bg-secondary/10 px-4">
                  {editingChapterId === chapter.id ? (
                    <div className="flex flex-1 items-center gap-2 py-2">
                      <Input
                        autoFocus
                        value={editingChapterTitle}
                        onChange={(e) => setEditingChapterTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") { e.preventDefault(); saveChapterTitle(chapter.id) }
                          if (e.key === "Escape") setEditingChapterId(null)
                        }}
                        className="h-8"
                        aria-label="Titre du chapitre"
                      />
                      <Button size="icon" variant="ghost" className="size-8" onClick={() => saveChapterTitle(chapter.id)} aria-label="Enregistrer">
                        <Check className="size-4 text-primary" />
                      </Button>
                      <Button size="icon" variant="ghost" className="size-8" onClick={() => setEditingChapterId(null)} aria-label="Annuler">
                        <X className="size-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">
                        {ci + 1}
                      </span>
                      <AccordionTrigger className="flex-1 py-3 text-sm font-semibold hover:no-underline">
                        {chapter.title}
                      </AccordionTrigger>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8 text-muted-foreground hover:text-foreground"
                          onClick={() => startRenameChapter(chapter.id, chapter.title)}
                          aria-label="Renommer"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteChapter(chapter.id)}
                          aria-label="Supprimer"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
                <AccordionContent>
                  <div className="p-4">
                    {chapter.lessons.length > 0 && (
                      <ul className="mb-3 flex flex-col gap-1.5">
                        {chapter.lessons.map((lesson, lessonIndex) => (
                          <li
                            key={lesson.id}
                            className="group flex items-center justify-between gap-2 rounded-lg border border-border/40 px-3 py-2.5 text-sm transition-colors hover:border-border/80 hover:bg-secondary/30"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                                {lesson.type === "VIDEO" ? (
                                  <Video className="size-3.5" />
                                ) : lesson.type === "PDF" ? (
                                  <FileText className="size-3.5" />
                                ) : (
                                  <Play className="size-3" />
                                )}
                              </span>
                              <span className="truncate font-medium">{lesson.title}</span>
                              <Badge variant="outline" className="hidden gap-1 text-[10px] font-normal text-muted-foreground sm:inline-flex">
                                <Clock className="size-3" />
                                {lesson.durationMin ?? 10} min
                              </Badge>
                            </div>
                            <div className="flex shrink-0 items-center gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="size-7"
                                disabled={reordering || lessonIndex === 0}
                                onClick={() => moveLesson(chapter, lessonIndex, -1)}
                                aria-label="Monter"
                              >
                                <ArrowUp className="size-3.5" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="size-7"
                                disabled={reordering || lessonIndex === chapter.lessons.length - 1}
                                onClick={() => moveLesson(chapter, lessonIndex, 1)}
                                aria-label="Descendre"
                              >
                                <ArrowDown className="size-3.5" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="size-7 text-muted-foreground hover:text-foreground"
                                onClick={() => openEditLesson(chapter.id, lesson)}
                                aria-label="Modifier"
                              >
                                <Pencil className="size-3.5" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="size-7 text-muted-foreground hover:text-destructive"
                                onClick={() => deleteLesson(chapter.id, lesson.id)}
                                aria-label="Supprimer"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}

                    {chapter.lessons.length === 0 && (
                      <div className="mb-3 flex items-center justify-center rounded-lg border border-dashed border-border/40 py-6">
                        <p className="text-xs text-muted-foreground/60">Aucune leçon dans ce chapitre</p>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => openCreateLesson(chapter.id)}>
                        <Plus className="size-4" /> Ajouter une leçon
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => onManageQuiz(chapter.id)}>
                        <ListChecks className="size-4" /> Quiz du chapitre
                      </Button>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      )}

      {/* Lesson dialog */}
      <Dialog open={!!lessonDraft} onOpenChange={(v) => !v && setLessonDraft(null)}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={saveLesson}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {lessonDraft?.type === "VIDEO" ? (
                  <Video className="size-5 text-primary" />
                ) : lessonDraft?.type === "PDF" ? (
                  <FileText className="size-5 text-primary" />
                ) : (
                  <Play className="size-5 text-primary" />
                )}
                {lessonDraft?.lessonId ? "Modifier la leçon" : "Nouvelle leçon"}
              </DialogTitle>
              <DialogDescription>
                {lessonDraft?.lessonId
                  ? "Modifiez le titre, le type de contenu ou le support pédagogique."
                  : "Définissez le titre et le contenu pédagogique de la leçon."}
              </DialogDescription>
            </DialogHeader>
            <div className="my-4 flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="l-title" className="text-xs font-medium text-muted-foreground">
                  Titre de la leçon
                </Label>
                <Input
                  id="l-title"
                  required
                  placeholder="ex: Les bases du langage Java"
                  value={lessonDraft?.title ?? ""}
                  onChange={(e) => setLessonDraft((f) => f && { ...f, title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <Label className="text-xs font-medium text-muted-foreground">Type de contenu</Label>
                  <Select
                    value={lessonDraft?.type}
                    onValueChange={(v) => setLessonDraft((f) => f && { ...f, type: v as LessonType })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="VIDEO">
                        <span className="flex items-center gap-2"><Video className="size-4" /> Vidéo</span>
                      </SelectItem>
                      <SelectItem value="TEXT">
                        <span className="flex items-center gap-2"><Play className="size-3" /> Texte</span>
                      </SelectItem>
                      <SelectItem value="PDF">
                        <span className="flex items-center gap-2"><FileText className="size-4" /> PDF</span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="l-dur" className="text-xs font-medium text-muted-foreground">
                    Durée (minutes)
                  </Label>
                  <Input
                    id="l-dur"
                    type="number"
                    min={1}
                    placeholder="15"
                    value={lessonDraft?.durationMin ?? ""}
                    onChange={(e) => setLessonDraft((f) => f && { ...f, durationMin: e.target.value })}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-border/40 bg-secondary/5 p-4">
                {lessonDraft?.type === "TEXT" ? (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="l-content" className="text-xs font-medium text-muted-foreground">
                      Contenu de la leçon
                    </Label>
                    <Textarea
                      id="l-content"
                      rows={8}
                      placeholder="Rédigez le contenu du cours (markdown supporté)…"
                      value={lessonDraft?.content ?? ""}
                      onChange={(e) => setLessonDraft((f) => f && { ...f, content: e.target.value })}
                      className="min-h-[180px]"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-2">
                      <Label className="text-xs font-medium text-muted-foreground">
                        {lessonDraft?.type === "VIDEO" ? "Importer une vidéo" : "Importer un PDF"}
                      </Label>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant={lessonDraft?.uploadedUrl ? "outline" : "default"}
                          size="sm"
                          disabled={uploading}
                          onClick={() => {
                            const input = document.createElement("input")
                            input.type = "file"
                            input.accept = lessonDraft?.type === "VIDEO" ? "video/*" : ".pdf,application/pdf"
                            input.onchange = async (e) => {
                              const file = (e.target as HTMLInputElement).files?.[0]
                              if (!file) return
                              if (file.size > 500 * 1024 * 1024) { toast.error("Fichier trop volumineux (max 500 Mo)"); return }
                              setUploading(true)
                              try {
                                const url = lessonDraft?.type === "VIDEO" ? await courseApi.uploadVideo(file, scope) : await courseApi.uploadPdf(file, scope)
                                setLessonDraft((f) => f && { ...f, uploadedUrl: url })
                                toast.success("Fichier importé avec succès")
                              } catch { toast.error("Échec de l'import") }
                              finally { setUploading(false) }
                            }
                            input.click()
                          }}
                        >
                          {uploading ? <Spinner className="size-4" /> : lessonDraft?.uploadedUrl ? <CheckCircle2 className="size-4" /> : <Upload className="size-4" />}
                          {uploading ? "Importation..." : lessonDraft?.uploadedUrl ? "Fichier importé" : "Choisir un fichier"}
                        </Button>
                        {lessonDraft?.uploadedUrl && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => setLessonDraft((f) => f && { ...f, uploadedUrl: "" })}>
                            Supprimer
                          </Button>
                        )}
                        {lessonDraft?.uploadedUrl ? (
                          <span className="flex items-center gap-1 text-xs text-chart-3">
                            <CheckCircle2 className="size-3" /> Fichier prêt
                          </span>
                        ) : null}
                      </div>
                      {!lessonDraft?.uploadedUrl && (
                        <p className="text-xs text-muted-foreground/70">
                          {lessonDraft?.type === "VIDEO" ? "Formats acceptés : MP4, WebM, OGG (max 500 Mo)" : "Format accepté : PDF (max 500 Mo)"}
                        </p>
                      )}
                    </div>
                    {!lessonDraft?.uploadedUrl && (
                      <>
                        <div className="relative">
                          <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t" />
                          </div>
                          <span className="relative flex justify-center text-xs text-muted-foreground/50 bg-background px-2">
                            ou lien externe
                          </span>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Label htmlFor="l-url" className="text-xs font-medium text-muted-foreground">
                            {lessonDraft?.type === "VIDEO" ? "URL de la vidéo" : "URL du document PDF"}
                          </Label>
                          <Input
                            id="l-url"
                            type="url"
                            placeholder={
                              lessonDraft?.type === "VIDEO"
                                ? "https://example.com/cours.mp4"
                                : "https://example.com/support.pdf"
                            }
                            value={lessonDraft?.url ?? ""}
                            onChange={(e) => setLessonDraft((f) => f && { ...f, url: e.target.value })}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={busy}>
                {busy && <Spinner className="size-4" />}
                {lessonDraft?.lessonId ? "Enregistrer les modifications" : "Ajouter la leçon"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

type QuestionDraft = { text: string; options: string[]; correctIndex: number; points: string }

function emptyQuestion(): QuestionDraft {
  return { text: "", options: ["", ""], correctIndex: 0, points: "10" }
}

function QuizzesTab({ courseId, chapters, initialChapterId, scope = "teacher" }: { courseId: string; chapters: NonNullable<Course["chapters"]>; initialChapterId?: string; scope?: "teacher" | "admin" }) {
  const [chapterId, setChapterId] = useState(initialChapterId || chapters[0]?.id || "")

  useEffect(() => {
    if (initialChapterId) setChapterId(initialChapterId)
  }, [initialChapterId])

  useEffect(() => {
    setChapterId(initialChapterId || chapters[0]?.id || "")
  }, [courseId, chapters])

  const activeChapter = chapterId || chapters[0]?.id || ""
  const { data: quizzes, mutate } = useSWR(activeChapter ? ["chapter-quizzes", activeChapter, scope] : null, () => {
    if (scope === "admin") {
      return quizApi.getAdminChapterQuizzes(activeChapter, courseId)
    }
      return quizApi.getTeacherChapterQuizzes(activeChapter, courseId).then((q) => (q ? [q] : []))
  })
  const { data: analytics } = useSWR(["quiz-analytics", courseId, scope], () =>
    scope === "admin" ? quizApi.adminGetCourseAnalytics(courseId) : quizApi.getCourseAnalytics(courseId),
  )
  const [title, setTitle] = useState("")
  const [aiTopics, setAiTopics] = useState<Record<string, string>>({})
  const [aiCounts, setAiCounts] = useState<Record<string, string>>({})
  const [aiDifficulties, setAiDifficulties] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  // Settings dialog (chrono + barème)
  const [settingsQuiz, setSettingsQuiz] = useState<Quiz | null>(null)
  const [durationMin, setDurationMin] = useState("15")
  const [passingScore, setPassingScore] = useState("20")

  // Custom question editor dialog
  const [questionsQuiz, setQuestionsQuiz] = useState<Quiz | null>(null)
  const [questionDrafts, setQuestionDrafts] = useState<QuestionDraft[]>([emptyQuestion()])
  const [loadingQuestionsFor, setLoadingQuestionsFor] = useState<string | null>(null)

  // Edit quiz (rename / move chapter) dialog
  const [editQuiz, setEditQuiz] = useState<Quiz | null>(null)
  const [editTitle, setEditTitle] = useState("")
  const [editChapterId, setEditChapterId] = useState("")

  async function createQuiz(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      if (scope === "admin") {
        await quizApi.adminCreateQuiz({ title, chapterId: activeChapter, courseId })
      } else {
        await quizApi.createQuiz({ title, chapterId: activeChapter, courseId })
      }
      toast.success("Quiz créé")
      setTitle("")
      mutate()
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  async function aiGenerate(quizId: string) {
    try {
      const topic = aiTopics[quizId] ?? "Général"
      const count = Number(aiCounts[quizId]) || 5
      const difficulty = aiDifficulties[quizId] ?? "MOYEN"
      if (scope === "admin") {
        await quizApi.adminAiGenerate(quizId, { topic, count, difficulty })
      } else {
        await quizApi.aiGenerate(quizId, { topic, count, difficulty })
      }
      toast.success("Questions générées par IA")
      mutate()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Génération impossible"
      toast.error(msg)
    }
  }

  function openEditQuiz(quiz: Quiz) {
    setEditQuiz(quiz)
    setEditTitle(quiz.title)
    setEditChapterId(quiz.chapterId)
  }

  async function saveEditQuiz(e: React.FormEvent) {
    e.preventDefault()
    if (!editQuiz) return
    if (!editTitle.trim()) {
      toast.error("Le titre est requis")
      return
    }
    setBusy(true)
    try {
      if (scope === "admin") {
        await quizApi.adminUpdateQuiz(editQuiz.id, { title: editTitle.trim(), chapterId: editChapterId })
      } else {
        await quizApi.updateQuiz(editQuiz.id, { title: editTitle.trim(), chapterId: editChapterId })
      }
      toast.success("Quiz modifié")
      setEditQuiz(null)
      mutate()
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  function openSettings(quiz: Quiz) {
    setSettingsQuiz(quiz)
    setDurationMin(String(quiz.durationMin ?? 15))
    setPassingScore(String(Math.round((quiz.totalPoints ?? 20) * 0.6)))
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault()
    if (!settingsQuiz) return
    setBusy(true)
    try {
      if (scope === "admin") {
        await quizApi.adminSetChrono(settingsQuiz.id, Number(durationMin) || 0)
        await quizApi.adminSetBareme(settingsQuiz.id, Number(passingScore) || 0)
      } else {
        await quizApi.setBareme(settingsQuiz.id, Number(passingScore) || 0)
      }
      toast.success("Chrono et barème enregistrés")
      setSettingsQuiz(null)
      mutate()
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  async function openQuestions(quiz: Quiz) {
    setLoadingQuestionsFor(quiz.id)
    try {
      const chapterQuizzes =
        scope === "admin"
          ? await quizApi.getAdminChapterQuizzes(quiz.chapterId || activeChapter, courseId)
          : await quizApi.getTeacherChapterQuizzes(quiz.chapterId || activeChapter, courseId).then((q) => (q ? [q] : []))
      const freshQuiz = chapterQuizzes.find((item) => item.id === quiz.id)

      if (!freshQuiz) {
        toast.error("Quiz introuvable")
        return
      }

      setQuestionsQuiz(freshQuiz)
      setQuestionDrafts([emptyQuestion()])
      mutate(chapterQuizzes, false)
    } catch {
      toast.error("Impossible de charger les questions")
    } finally {
      setLoadingQuestionsFor(null)
    }
  }

  function updateDraft(i: number, patch: Partial<QuestionDraft>) {
    setQuestionDrafts((d) => d.map((q, idx) => (idx === i ? { ...q, ...patch } : q)))
  }

  function updateOption(qi: number, oi: number, value: string) {
    setQuestionDrafts((d) => d.map((q, idx) => (idx === qi ? { ...q, options: q.options.map((o, j) => (j === oi ? value : o)) } : q)))
  }

  async function deleteQuestion(questionId: string) {
    if (!questionsQuiz) return
    try {
      if (scope === "admin") {
        await quizApi.adminRemoveQuestion(questionsQuiz.id, questionId)
      } else {
        await quizApi.removeQuestion(questionsQuiz.id, questionId)
      }
      toast.success("Question supprimée")
      mutate()
    } catch {
      toast.error("Échec de la suppression")
    }
  }

  async function saveQuestions(e: React.FormEvent) {
    e.preventDefault()
    if (!questionsQuiz) return
    const valid = questionDrafts.filter((q) => q.text.trim() && q.options.filter((o) => o.trim()).length >= 2)
    if (valid.length === 0) {
      toast.error("Ajoutez au moins une question avec 2 réponses")
      return
    }
    setBusy(true)
    try {
      const newQuestions = valid.map((q, i) => ({
        id: `q-${Date.now()}-${i}`,
        text: q.text,
        options: q.options.filter((o) => o.trim()).map((text, oi) => ({ id: `opt-${Date.now()}-${i}-${oi}`, text })),
        correctIndex: q.correctIndex,
        points: Number(q.points) || 1,
      }))
      const saved = scope === "admin"
        ? await quizApi.adminAddQuestions(questionsQuiz.id, newQuestions)
        : await quizApi.addQuestions(questionsQuiz.id, newQuestions)
      setQuestionsQuiz((prev) => prev ? { ...prev, questions: [...prev.questions, ...saved] } : prev)
      setQuestionDrafts([emptyQuestion()])
      toast.success(`${valid.length} question(s) ajoutée(s)`)
      mutate()
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      {analytics && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border/60 bg-gradient-to-br from-background to-primary/5 p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Award className="size-4" />
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground/60">Score moyen</p>
                <p className="text-2xl font-bold text-foreground">{Math.round(analytics.averageScore)}%</p>
              </div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary/10">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.round(analytics.averageScore)}%` }} />
            </div>
          </div>
          <div className="rounded-xl border border-border/60 bg-gradient-to-br from-background to-chart-4/5 p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-chart-4/10 text-chart-4">
                <ListChecks className="size-4" />
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground/60">Tentatives</p>
                <p className="text-2xl font-bold text-foreground">{analytics.submissionCount}</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-border/60 bg-gradient-to-br from-background to-chart-3/5 p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-chart-3/10 text-chart-3">
                <Check className="size-4" />
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground/60">Taux de réussite</p>
                <p className="text-2xl font-bold text-foreground">{Math.round(analytics.passRate)}%</p>
              </div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-chart-3/10">
              <div className="h-full rounded-full bg-chart-3 transition-all" style={{ width: `${Math.round(analytics.passRate)}%` }} />
            </div>
          </div>
        </div>
      )}

      <Card className="overflow-hidden border-border/60 shadow-sm">
        <CardHeader className="border-b border-border/40 bg-secondary/20 pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <ListChecks className="size-4 text-primary" /> Nouveau quiz
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <form onSubmit={createQuiz} className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Label htmlFor="quiz-title" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Titre du quiz
                </Label>
                <Input
                  id="quiz-title"
                  required
                  placeholder="ex: Évaluation chapitre 1"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              {chapters.length > 0 && (
                <div className="sm:w-56">
                  <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    Chapitre associé
                  </Label>
                  <Select value={activeChapter} onValueChange={setChapterId}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {chapters.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <Button type="submit" disabled={busy || !activeChapter} className="shrink-0">
                <Plus className="size-4" /> Créer le quiz
              </Button>
            </div>
          </form>
          {!activeChapter && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="flex size-4 items-center justify-center rounded-full bg-muted-foreground/10 text-[10px]">i</span>
              Ajoutez d&apos;abord un chapitre dans l&apos;onglet Programme.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="space-y-3">
        {(quizzes ?? []).length === 0 && chapters.length > 0 && (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border/60 py-10 text-center">
            <ListChecks className="size-10 text-muted-foreground/40" />
            <div>
              <p className="font-medium">Aucun quiz</p>
              <p className="text-sm text-muted-foreground">Créez un quiz pour évaluer les apprenants sur ce chapitre.</p>
            </div>
          </div>
        )}
        {(quizzes ?? []).map((quiz) => (
          <Card key={quiz.id} className="overflow-hidden border-border/60 shadow-sm transition-shadow hover:shadow-md">
            <CardHeader className="border-b border-border/40 bg-secondary/20 pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-3 text-base font-semibold">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <ListChecks className="size-4" />
                  </span>
                  {quiz.title}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="gap-1.5 text-xs font-medium">
                    <ListChecks className="size-3 text-muted-foreground" />
                    {quiz.questions.length} Q
                  </Badge>
                  <Badge variant="secondary" className="gap-1.5 text-xs font-medium">
                    <Clock className="size-3 text-muted-foreground" />
                    {quiz.durationMin ?? 15} min
                  </Badge>
                  <Badge variant="secondary" className="gap-1.5 text-xs font-medium">
                    <Award className="size-3 text-muted-foreground" />
                    {quiz.totalPoints ?? 20} pts
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border/60 bg-gradient-to-br from-secondary/20 to-secondary/5 p-3">
                <div className="min-w-40 flex-1">
                  <Label htmlFor={`ai-${quiz.id}`} className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Sparkles className="size-3 text-purple-500" /> Génération IA — sujet
                  </Label>
                  <Input
                    id={`ai-${quiz.id}`}
                    placeholder="ex: Microservices, Eureka…"
                    value={aiTopics[quiz.id] ?? ""}
                    onChange={(e) => setAiTopics((prev) => ({ ...prev, [quiz.id]: e.target.value }))}
                    className="h-9 border-border/60"
                  />
                </div>
                <div className="w-24">
                  <Label htmlFor={`ai-count-${quiz.id}`} className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    Nb questions
                  </Label>
                  <Input
                    id={`ai-count-${quiz.id}`}
                    type="number"
                    min={1}
                    max={20}
                    value={aiCounts[quiz.id] ?? "5"}
                    onChange={(e) => setAiCounts((prev) => ({ ...prev, [quiz.id]: e.target.value }))}
                    className="h-9 border-border/60"
                  />
                </div>
                <div className="w-28">
                  <Label htmlFor={`ai-diff-${quiz.id}`} className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    Difficulté
                  </Label>
                  <select
                    id={`ai-diff-${quiz.id}`}
                    value={aiDifficulties[quiz.id] ?? "MOYEN"}
                    onChange={(e) => setAiDifficulties((prev) => ({ ...prev, [quiz.id]: e.target.value }))}
                    className="flex h-9 w-full rounded-md border border-border/60 bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="FACILE">Facile</option>
                    <option value="MOYEN">Moyen</option>
                    <option value="DIFFICILE">Difficile</option>
                  </select>
                </div>
                <Button
                  size="sm"
                  onClick={() => aiGenerate(quiz.id)}
                  className="shrink-0 bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-sm hover:from-violet-500 hover:to-purple-500"
                >
                  <Sparkles className="size-3.5" /> Générer
                </Button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/40 pt-3">
                <Button size="sm" variant="outline" onClick={() => openEditQuiz(quiz)} className="gap-1.5">
                  <Pencil className="size-3.5" /> Modifier
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={loadingQuestionsFor === quiz.id}
                  onClick={() => openQuestions(quiz)}
                  className="gap-1.5"
                >
                  {loadingQuestionsFor === quiz.id ? <Spinner className="size-3.5" /> : <ListPlus className="size-3.5" />} Questions
                </Button>
                <Button size="sm" variant="outline" onClick={() => openSettings(quiz)} className="gap-1.5">
                  <Settings2 className="size-3.5" /> Chrono & barème
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto gap-1.5 text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    const action = scope === "admin" ? quizApi.adminDeleteQuiz(quiz.id) : quizApi.deleteQuiz(quiz.id)
                    action.then(() => { toast.success("Quiz supprimé"); mutate() })
                  }}
                >
                  <Trash2 className="size-3.5" /> Supprimer
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit quiz dialog */}
      <Dialog open={!!editQuiz} onOpenChange={(v) => !v && setEditQuiz(null)}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={saveEditQuiz}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Pencil className="size-4 text-primary" /> Modifier le quiz
              </DialogTitle>
              <DialogDescription>Renommez le quiz ou déplacez-le vers un autre chapitre.</DialogDescription>
            </DialogHeader>
            <div className="my-4 flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="edit-quiz-title" className="text-xs font-medium text-muted-foreground">Titre du quiz</Label>
                <Input id="edit-quiz-title" required value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
              </div>
              {chapters.length > 0 && (
                <div className="flex flex-col gap-2">
                  <Label className="text-xs font-medium text-muted-foreground">Chapitre</Label>
                  <Select value={editChapterId} onValueChange={setEditChapterId}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {chapters.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="submit" disabled={busy}>{busy && <Spinner className="size-4" />} Enregistrer</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Chrono & barème dialog */}
      <Dialog open={!!settingsQuiz} onOpenChange={(v) => !v && setSettingsQuiz(null)}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={saveSettings}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Settings2 className="size-4 text-primary" /> Chrono &amp; barème
              </DialogTitle>
              <DialogDescription>Définissez la durée du chronomètre et le total de points du quiz.</DialogDescription>
            </DialogHeader>
            <div className="my-4 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="q-duration" className="text-xs font-medium text-muted-foreground">Durée (minutes)</Label>
                  <Input id="q-duration" type="number" min={0} value={durationMin} onChange={(e) => setDurationMin(e.target.value)} placeholder="15" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="q-points" className="text-xs font-medium text-muted-foreground">Seuil de réussite (points)</Label>
                  <Input id="q-points" type="number" min={0} value={passingScore} onChange={(e) => setPassingScore(e.target.value)} placeholder="20" />
                </div>
              </div>
              <div className="rounded-lg border border-border/40 bg-secondary/10 p-3">
                <p className="text-xs text-muted-foreground/70">
                  Le chronomètre limite le temps de réponse. Le seuil de réussite est le nombre minimum de points requis pour valider le quiz.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={busy}>{busy && <Spinner className="size-4" />} Enregistrer</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Questions dialog */}
      <Dialog open={!!questionsQuiz} onOpenChange={(v) => !v && setQuestionsQuiz(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <form onSubmit={saveQuestions}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ListChecks className="size-4 text-primary" /> Questions — {questionsQuiz?.title}
              </DialogTitle>
              <DialogDescription>
                {questionsQuiz?.questions?.length
                  ? `${questionsQuiz.questions.length} question(s) existante(s) — ajoutez-en de nouvelles ci-dessous.`
                  : "Ajoutez vos premières questions."}
              </DialogDescription>
            </DialogHeader>

            {/* Existing questions */}
            {!!questionsQuiz?.questions?.length && (
              <div className="my-4 flex flex-col gap-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                  <ListChecks className="size-4" /> Questions enregistrées ({questionsQuiz.questions.length})
                </p>
                {questionsQuiz.questions.map((qq, qi) => (
                  <div key={qq.id} className="rounded-xl border border-border/60 bg-card shadow-sm">
                    <div className="flex items-center justify-between border-b border-border/40 bg-gradient-to-r from-secondary/20 to-secondary/5 px-4 py-2.5">
                      <span className="text-sm font-semibold">Question #{qi + 1}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">{qq.points ?? 1} pt{(qq.points ?? 1) > 1 ? "s" : ""}</Badge>
                        <Button type="button" size="icon" variant="ghost" className="size-7 text-muted-foreground hover:text-destructive" onClick={() => deleteQuestion(qq.id)} aria-label="Supprimer">
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 p-4">
                      <p className="text-sm font-medium leading-relaxed">{qq.text}</p>
                      <div className="flex flex-col gap-1.5 pl-2">
                        {qq.options.map((opt, oi) => (
                          <div
                            key={opt.id}
                            className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                              qq.correctIndex === oi
                                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                                : "border-border/40 bg-card"
                            }`}
                          >
                            {qq.correctIndex === oi ? (
                              <Check className="size-3.5 shrink-0 text-emerald-600" />
                            ) : (
                              <span className="size-3.5 shrink-0" />
                            )}
                            {opt.text}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Separator */}
            {!!questionsQuiz?.questions?.length && (
              <div className="relative my-2">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border/40" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-background px-3 text-xs text-muted-foreground/60">Nouvelles questions</span>
                </div>
              </div>
            )}

            {/* New questions drafts */}
            <div className="my-4 flex flex-col gap-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <Plus className="size-4" /> Ajouter des questions
              </p>
              {questionDrafts.map((q, qi) => (
                <div key={qi} className="rounded-xl border border-border/60 bg-card shadow-sm">
                  <div className="flex items-center justify-between border-b border-border/40 bg-gradient-to-r from-secondary/20 to-secondary/5 px-4 py-2.5">
                    <span className="text-sm font-semibold">Question {qi + 1}</span>
                    {questionDrafts.length > 1 && (
                      <Button type="button" size="icon" variant="ghost" className="size-7 text-muted-foreground hover:text-destructive" onClick={() => setQuestionDrafts((d) => d.filter((_, i) => i !== qi))} aria-label="Supprimer">
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-col gap-3 p-4">
                    <Input
                      placeholder="Intitulé de la question"
                      value={q.text}
                      onChange={(e) => updateDraft(qi, { text: e.target.value })}
                      className="border-border/60"
                    />
                    <div className="flex flex-col gap-2">
                      {q.options.map((opt, oi) => (
                        <div
                          key={oi}
                          className="flex items-center gap-2 rounded-lg border border-border/40 bg-secondary/5 px-3 py-2 transition-colors hover:border-border/60"
                        >
                          <input
                            type="radio"
                            name={`correct-${qi}`}
                            checked={q.correctIndex === oi}
                            onChange={() => updateDraft(qi, { correctIndex: oi })}
                            aria-label={`Réponse correcte ${oi + 1}`}
                            className="size-4 accent-primary shrink-0"
                          />
                          <Input
                            placeholder={`Réponse ${oi + 1}`}
                            value={opt}
                            onChange={(e) => updateOption(qi, oi, e.target.value)}
                            className="h-9 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                          />
                          {q.options.length > 2 && (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                              onClick={() =>
                                updateDraft(qi, {
                                  options: q.options.filter((_, j) => j !== oi),
                                  correctIndex: Math.min(q.correctIndex, q.options.length - 2),
                                })
                              }
                              aria-label="Supprimer la réponse"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          )}
                        </div>
                      ))}
                      <div className="flex items-center justify-between pt-1">
                        <Button type="button" size="sm" variant="ghost" onClick={() => updateDraft(qi, { options: [...q.options, ""] })} className="gap-1.5 text-muted-foreground">
                          <Plus className="size-3.5" /> Ajouter une réponse
                        </Button>
                        <div className="flex items-center gap-2">
                          <Label htmlFor={`pts-${qi}`} className="text-xs text-muted-foreground">Points</Label>
                          <Input
                            id={`pts-${qi}`}
                            type="number"
                            min={0}
                            className="h-8 w-20 text-xs"
                            value={q.points}
                            onChange={(e) => updateDraft(qi, { points: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>
                    <p className="flex items-center gap-1 text-[11px] text-muted-foreground/60">
                      <span className="flex size-3.5 items-center justify-center rounded-full bg-muted-foreground/10 text-[9px]">i</span>
                      Sélectionnez le bouton radio de la bonne réponse.
                    </p>
                  </div>
                </div>
              ))}
              <Button type="button" variant="outline" onClick={() => setQuestionDrafts((d) => [...d, emptyQuestion()])} className="gap-2 border-dashed">
                <Plus className="size-4" /> Ajouter une question
              </Button>
            </div>

            <DialogFooter className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground/60">Seules les nouvelles questions seront enregistrées.</span>
              <Button type="submit" disabled={busy} className="gap-2">{busy && <Spinner className="size-4" />} Enregistrer les nouvelles questions</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
