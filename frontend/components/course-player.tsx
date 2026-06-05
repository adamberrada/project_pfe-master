"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  FileText,
  GraduationCap,
  ListChecks,
  Play,
  Sparkles,
  Video,
  Zap,
} from "lucide-react"
import { toast } from "sonner"
import type { Course, Lesson, Quiz } from "@/lib/api"
import { quizApi } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { QuizRunner } from "@/components/quiz-runner"
import { cn } from "@/lib/utils"

function LessonContent({ lesson }: { lesson: Lesson | null }) {
  if (!lesson) return null

  if (lesson.type === "VIDEO") {
    return lesson.url ? (
      <div className="flex flex-col gap-4">
        <div className="relative overflow-hidden rounded-xl bg-black shadow-2xl">
          <video src={lesson.url} controls className="aspect-video w-full" />
        </div>
        <a
          href={lesson.url}
          download
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 self-start rounded-lg border px-4 py-2 text-sm hover:bg-secondary transition-colors"
        >
          <Download className="size-4" />
          Télécharger la vidéo
        </a>
      </div>
    ) : (
      <div className="flex h-56 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/5 to-purple-500/5 border-2 border-dashed border-blue-200 dark:border-blue-800">
        <div className="flex flex-col items-center gap-3 text-blue-400">
          <Video className="size-12" />
          <p className="text-sm font-medium">Vidéo en cours de chargement</p>
        </div>
      </div>
    )
  }

  if (lesson.type === "PDF") {
    return lesson.url ? (
      <div className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-xl border border-border shadow-lg">
          <iframe
            src={lesson.url.includes("http") ? `https://docs.google.com/viewer?url=${encodeURIComponent(lesson.url)}&embedded=true` : lesson.url}
            title={lesson.title}
            className="h-[75vh] w-full"
          />
        </div>
        <a
          href={lesson.url}
          download
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 self-start rounded-lg border px-4 py-2 text-sm hover:bg-secondary transition-colors"
        >
          <Download className="size-4" />
          Télécharger le PDF
        </a>
      </div>
    ) : (
      <div className="flex h-56 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/5 to-orange-500/5 border-2 border-dashed border-amber-200 dark:border-amber-800">
        <div className="flex flex-col items-center gap-3 text-amber-400">
          <FileText className="size-12" />
          <p className="text-sm font-medium">Document en cours de préparation</p>
        </div>
      </div>
    )
  }

  return lesson.content ? (
    <div className="prose prose-sm dark:prose-invert max-w-none rounded-xl border border-border bg-card p-8 shadow-sm"
      dangerouslySetInnerHTML={{ __html: lesson.content }}
    />
  ) : (
    <div className="flex h-56 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/5 to-teal-500/5 border-2 border-dashed border-emerald-200 dark:border-emerald-800">
      <div className="flex flex-col items-center gap-3 text-emerald-400">
        <BookOpen className="size-12" />
        <p className="text-sm font-medium">Contenu texte à venir</p>
      </div>
    </div>
  )
}

export function CoursePlayer({
  course,
  onComplete,
}: {
  course: Course
  onComplete?: () => void
}) {
  const chapters = course.chapters ?? []
  const allLessons = chapters.flatMap((ch) => ch.lessons)
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(allLessons[0] ?? null)
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null)
  const [completed, setCompleted] = useState<Set<string>>(new Set(allLessons.filter((l) => l.completed).map((l) => l.id)))

  useEffect(() => {
    const ids = new Set(allLessons.filter((l) => l.completed).map((l) => l.id))
    setCompleted(ids)
  }, [course.id])
  const [passedQuizzes, setPassedQuizzes] = useState<Set<string>>(new Set())

  const currentIndex = activeLesson ? allLessons.findIndex((l) => l.id === activeLesson.id) : -1
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null
  const nextLesson = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null
  const total = allLessons.length
  const done = completed.size

  function isLessonCompleted(lessonId: string) {
    return completed.has(lessonId)
  }

  function goToLesson(lesson: Lesson) {
    setActiveLesson(lesson)
  }

  function goPrev() {
    if (prevLesson) goToLesson(prevLesson)
  }

  function goNext() {
    if (nextLesson) goToLesson(nextLesson)
  }

  async function handleComplete(lessonId: string) {
    try {
      const { courseApi } = await import("@/lib/api")
      await courseApi.completeLesson(lessonId)
      setCompleted((prev) => new Set(prev).add(lessonId))
      onComplete?.()
      toast.success("Leçon terminée")
    } catch {
      toast.error("Action impossible")
    }
  }

  function isQuizPassed(chapterId: string) {
    return passedQuizzes.has(chapterId)
  }

  function handleQuizPassed(chapterId: string) {
    setPassedQuizzes((prev) => new Set(prev).add(chapterId))
  }

  async function handleOpenQuiz(chapterId: string) {
    try {
      const quiz = await quizApi.getChapterQuizzes(chapterId)
      if (!quiz) {
        toast.info("Aucun quiz pour ce chapitre")
        return
      }
      setActiveQuiz(quiz)
    } catch {
      toast.info("Aucun quiz disponible pour ce chapitre pour le moment")
    }
  }

  return (
    <>
      {/* Two-column player */}
      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        {/* ===== SYLLABUS SIDEBAR ===== */}
        <div className="order-2 xl:order-1">
          <div className="rounded-2xl border border-border bg-card shadow-sm xl:sticky xl:top-24">
            <div className="border-b border-border px-5 py-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Plan du cours</h3>
                <span className="text-xs text-muted-foreground">
                  {done}/{total}
                </span>
              </div>
              <Progress value={total > 0 ? (done / total) * 100 : 0} className="mt-2 h-1.5" />
            </div>

            <div className="divide-y divide-border">
              {/* Certificate section when all done */}
              {total > 0 && done === total && (
                <div className="relative flex flex-col items-center gap-3 overflow-hidden px-5 py-6 text-center">
                  {/* Confetti particles */}
                  <Confetti />
                  {/* Celebration icon */}
                  <div className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg">
                    <Sparkles className="size-7 text-white" />
                  </div>
                  <div>
                    <p className="text-base font-bold text-foreground">Cours terminé ! 🎉</p>
                    <p className="text-xs text-muted-foreground">Toutes les leçons sont complétées.</p>
                  </div>
                  {/* XP reward */}
                  <div className="flex items-center gap-1.5 rounded-full bg-chart-3/10 px-4 py-1.5 text-sm font-semibold text-chart-3">
                    <Zap className="size-4" />
                    +{total * 10} XP
                  </div>
                  <Button
                    size="sm"
                    className="w-full bg-gradient-to-r from-chart-3 to-emerald-500 text-white shadow-md hover:from-chart-3/90 hover:to-emerald-500/90"
                    onClick={async () => {
                      const { courseApi } = await import("@/lib/api")
                      try {
                        await courseApi.downloadCertificate(course.id)
                        toast.success("Certificat téléchargé")
                      } catch {
                        toast.error("Certificat non disponible")
                      }
                    }}
                  >
                    <GraduationCap className="mr-1.5 size-4" />
                    Télécharger le certificat
                  </Button>
                </div>
              )}

              {chapters.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">Programme à venir.</p>
              ) : (
                chapters.map((chapter, idx) => {
                  const chDone = chapter.lessons.filter((l) => isLessonCompleted(l.id)).length
                  const chTotal = chapter.lessons.length
                  return (
                    <div key={chapter.id} className="group/chapter">
                      {/* Chapter header */}
                      <div className="flex items-center gap-3 px-5 py-3.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/60 text-xs font-bold text-primary-foreground shadow-sm">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{chapter.title}</p>
                        </div>
                      </div>

                      {/* Lesson list */}
                      <div className="pb-3">
                        {chapter.lessons.map((lesson) => {
                          const isActive = activeLesson?.id === lesson.id
                          const comp = isLessonCompleted(lesson.id)
                          return (
                            <button
                              key={lesson.id}
                              type="button"
                              onClick={() => goToLesson(lesson)}
                              className={cn(
                                "relative flex w-full items-center gap-3 border-l-2 px-5 py-2.5 text-left text-sm transition-all",
                                isActive
                                  ? "border-l-primary bg-gradient-to-r from-primary/5 to-transparent"
                                  : "border-l-transparent hover:border-l-border hover:bg-secondary/50",
                              )}
                            >
                              {/* Status dot */}
                              <span className="flex shrink-0 items-center justify-center">
                                {comp ? (
                                  <span className="flex size-5 items-center justify-center rounded-full bg-chart-3/15">
                                    <CheckCircle2 className="size-4 text-chart-3" />
                                  </span>
                                ) : isActive ? (
                                  <span className="flex size-5 items-center justify-center rounded-full bg-primary/15">
                                    <Play className="size-3.5 fill-primary text-primary" />
                                  </span>
                                ) : (
                                  <Circle className="size-4 text-muted-foreground/30" />
                                )}
                              </span>

                              {/* Title */}
                              <div className="min-w-0 flex-1">
                                <span className={cn("block truncate", isActive && "font-medium text-primary")}>
                                  {lesson.title}
                                </span>
                              </div>
                            </button>
                          )
                        })}

                        {/* Quiz button */}
                        <button
                          type="button"
                          onClick={() => handleOpenQuiz(chapter.id)}
                          className={cn(
                            "mx-4 mt-1.5 flex w-[calc(100%-2rem)] items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs transition-colors",
                            isQuizPassed(chapter.id)
                              ? "border-chart-3/40 bg-chart-3/5 text-chart-3 hover:border-chart-3/60 hover:text-chart-3"
                              : "border-border text-muted-foreground hover:border-primary/30 hover:text-primary",
                          )}
                        >
                          <ListChecks className="size-3.5" />
                          {isQuizPassed(chapter.id) ? "Quiz réussi" : `Quiz du chapitre ${idx + 1}`}
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>

        {/* ===== MAIN CONTENT ===== */}
        <div className="order-1 xl:order-2">
          {activeLesson ? (
            <div className="flex flex-col gap-4">
              {/* Lesson header */}
              <div className="rounded-2xl border border-border bg-gradient-to-br from-card to-secondary/30 p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      {isLessonCompleted(activeLesson.id) && (
                        <Badge variant="outline" className="border-0 bg-chart-3/10 text-chart-3">
                          <CheckCircle2 className="mr-1 size-3" />
                          Terminée
                        </Badge>
                      )}
                    </div>
                    <h2 className="text-xl font-bold tracking-tight">{activeLesson.title}</h2>
                  </div>

                  {!isLessonCompleted(activeLesson.id) && (
                    <Button
                      onClick={() => handleComplete(activeLesson.id)}
                      className="shrink-0 bg-gradient-to-r from-chart-3 to-emerald-500 text-white shadow-md hover:from-chart-3/90 hover:to-emerald-500/90"
                    >
                      <CheckCircle2 className="mr-1.5 size-4" />
                      Terminer
                    </Button>
                  )}
                </div>
              </div>

              {/* Lesson content */}
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <LessonContent lesson={activeLesson} />
              </div>

              {/* Navigation */}
              <div className="flex items-center justify-between gap-4">
                <Button
                  variant="outline"
                  disabled={!prevLesson}
                  onClick={goPrev}
                  className="max-w-[45%] truncate shadow-sm"
                >
                  <ChevronLeft className="mr-1.5 size-4 shrink-0" />
                  <span className="truncate">{prevLesson ? prevLesson.title : "Début"}</span>
                </Button>

                <span className="shrink-0 text-xs text-muted-foreground">
                  {currentIndex + 1} / {total}
                </span>

                <Button
                  variant="outline"
                  disabled={!nextLesson}
                  onClick={goNext}
                  className="max-w-[45%] truncate shadow-sm"
                >
                  <span className="truncate">{nextLesson ? nextLesson.title : "Fin"}</span>
                  <ChevronRight className="ml-1.5 size-4 shrink-0" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-gradient-to-br from-card to-secondary/20 px-6 py-24 text-center">
              <div className="mb-4 flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5">
                <GraduationCap className="size-10 text-primary/60" />
              </div>
              <h3 className="text-lg font-semibold">Prêt à apprendre ?</h3>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Sélectionnez une leçon dans le plan du cours pour commencer votre apprentissage.
              </p>
            </div>
          )}
        </div>
      </div>

      {activeQuiz && (
        <QuizRunner
          quiz={activeQuiz}
          open={!!activeQuiz}
          onOpenChange={(v) => !v && setActiveQuiz(null)}
          onPassed={() => handleQuizPassed(activeQuiz.chapterId)}
        />
      )}
    </>
  )
}

/** Confetti celebration animation */
function Confetti() {
  const colors = ["#22c55e", "#eab308", "#f97316", "#ef4444", "#3b82f6", "#a855f7"]
  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    color: colors[i % colors.length],
    left: Math.random() * 100,
    delay: Math.random() * 0.5,
    duration: 1 + Math.random() * 1.5,
    size: 4 + Math.random() * 8,
  }))
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <style>{`
        @keyframes confetti-fall {
          0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(200px) rotate(720deg); opacity: 0; }
        }
      `}</style>
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-sm"
          style={{
            left: `${p.left}%`,
            top: "-10px",
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            animation: `confetti-fall ${p.duration}s ease-out ${p.delay}s forwards`,
          }}
        />
      ))}
    </div>
  )
}
