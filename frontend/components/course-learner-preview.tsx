"use client"

import { useState } from "react"
import useSWR from "swr"
import { BookOpen, ChevronDown, Clock, GraduationCap, ListChecks, Star, Tag, Users } from "lucide-react"
import { toast } from "sonner"
import { courseApi, quizApi, type Quiz, type Lesson } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Spinner } from "@/components/ui/spinner"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { QuizRunner } from "@/components/quiz-runner"
import { LessonDialogBody, ReviewList } from "@/components/course-display"

const levelLabels = { BEGINNER: "Débutant", INTERMEDIATE: "Intermédiaire", ADVANCED: "Avancé" }

/**
 * Read-only learner-style preview of a course, reusing the exact same display
 * components as the learner course detail page. Used by the admin to consult a
 * course as a learner would (chapters, lesson content, quizzes, reviews).
 */
export function CourseLearnerPreview({ courseId }: { courseId: string }) {
  const { data: course, isLoading } = useSWR(["admin-course-preview", courseId], () => courseApi.getAdminCourse(courseId))
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null)
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null)
  const [showPlan, setShowPlan] = useState(true)

  if (isLoading || !course) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  async function openQuiz(chapterId: string) {
    try {
      const quiz = await quizApi.getChapterQuizzes(chapterId)
      if (!quiz) {
        toast.info("Aucun quiz pour ce chapitre")
        return
      }
      setActiveQuiz(quiz)
    } catch {
      toast.error("Impossible de charger le quiz")
    }
  }

  return (
    <div>
      {/* Hero */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="relative aspect-[16/5] w-full bg-gradient-to-br from-primary/20 via-accent/15 to-secondary">
          {course.thumbnailUrl ? (
            <img
              src={course.thumbnailUrl || "/placeholder.svg"}
              alt={course.title}
              className="absolute inset-0 size-full object-cover"
              crossOrigin="anonymous"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <GraduationCap className="size-14 text-primary/30" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{levelLabels[course.level]}</Badge>
              {course.category && <Badge variant="secondary">{course.category}</Badge>}
            </div>
            <h1 className="mt-2 text-balance text-xl font-semibold tracking-tight md:text-2xl">{course.title}</h1>
          </div>
        </div>
      </div>

      {/* Stats strip */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Star className="size-4 fill-chart-4 text-chart-4" />} label="Note" value={course.rating > 0 ? course.rating.toFixed(1) : "—"} />
        <Stat icon={<Users className="size-4 text-primary" />} label="Étudiants" value={String(course.studentsCount)} />
        <Stat icon={<BookOpen className="size-4 text-primary" />} label="Leçons" value={String(course.lessonsCount)} />
        <Stat icon={<Clock className="size-4 text-primary" />} label="Durée" value={`${course.durationHours} h`} />
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base">À propos de ce cours</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-pretty leading-relaxed text-muted-foreground">{course.description}</p>
          <div className="mt-4 flex items-center gap-2 text-sm">
            <div className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
              <GraduationCap className="size-4" />
            </div>
            <span className="text-muted-foreground">Par <span className="font-medium text-foreground">{course.teacher}</span></span>
          </div>
          {course.tags && course.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {course.tags.map((tag) => (
                <Badge key={tag} variant="outline" className="gap-1 text-xs">
                  <Tag className="size-3" /> {tag}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <button type="button" onClick={() => setShowPlan(!showPlan)} className="flex w-full items-center justify-between text-left">
            <CardTitle className="flex items-center gap-2 text-base">
              <ListChecks className="size-4 text-primary" /> Plan du cours
            </CardTitle>
            <ChevronDown className={`size-4 text-muted-foreground transition-transform ${showPlan ? "rotate-0" : "-rotate-90"}`} />
          </button>
        </CardHeader>
        {showPlan && (
          <CardContent>
            <Accordion type="multiple" defaultValue={course.chapters?.map((c) => c.id)} className="flex w-full flex-col gap-3">
              {course.chapters?.map((chapter, idx) => (
                <AccordionItem key={chapter.id} value={chapter.id} className="overflow-hidden rounded-xl border border-border bg-card">
                  <AccordionTrigger className="px-4 py-3 hover:no-underline [&>svg]:text-muted-foreground">
                    <div className="flex flex-1 items-center gap-3 text-left">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">
                        {idx + 1}
                      </span>
                      <p className="text-sm font-medium leading-tight">{chapter.title}</p>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-4 pb-4">
                    {chapter.lessons.length === 0 ? (
                      <p className="py-2 text-xs text-muted-foreground">Aucune leçon</p>
                    ) : (
                      <ul className="divide-y divide-border">
                        {chapter.lessons.map((lesson) => (
                          <li key={lesson.id} className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
                            <span className="size-1.5 shrink-0 rounded-full bg-primary/30" />
                            {lesson.title}
                          </li>
                        ))}
                      </ul>
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        )}
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Star className="size-4 text-chart-4" /> Avis des étudiants
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ReviewList reviews={course.reviews ?? []} />
        </CardContent>
      </Card>

      <Dialog open={!!activeLesson} onOpenChange={(v) => !v && setActiveLesson(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{activeLesson?.title}</DialogTitle>
            <DialogDescription>
              {activeLesson?.type === "VIDEO"
                ? "Vidéo"
                : activeLesson?.type === "PDF"
                  ? "Document PDF"
                  : "Leçon texte"}
              {typeof activeLesson?.durationMin === "number" && ` · ${activeLesson.durationMin} min`}
            </DialogDescription>
          </DialogHeader>
          <LessonDialogBody lesson={activeLesson} />
        </DialogContent>
      </Dialog>

      {activeQuiz && <QuizRunner quiz={activeQuiz} open={!!activeQuiz} onOpenChange={(v) => !v && setActiveQuiz(null)} />}
    </div>
  )
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-secondary/40 p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">{icon}{label}</div>
      <p className="mt-1 text-lg font-semibold tracking-tight">{value}</p>
    </div>
  )
}
