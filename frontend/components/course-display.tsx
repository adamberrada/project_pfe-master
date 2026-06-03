"use client"

import { CheckCircle2, Circle, ListChecks, PlayCircle, Star } from "lucide-react"
import type { Course, Lesson, Review } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

/**
 * Shared course syllabus (chapters + lessons) used by the learner course page,
 * the admin learner-preview, etc. Action handlers are optional so the same
 * component renders both interactive (enrolled) and read-only previews.
 */
export function CourseSyllabus({
  course,
  onSelectLesson,
  onCompleteLesson,
  onOpenQuiz,
}: {
  course: Course
  onSelectLesson: (lesson: Lesson) => void
  onCompleteLesson?: (lessonId: string) => void
  onOpenQuiz?: (chapterId: string) => void
}) {
  const chapters = course.chapters ?? []

  if (chapters.length === 0) {
    return <p className="text-sm text-muted-foreground">Le programme sera bientôt disponible.</p>
  }

  return (
    <Accordion type="multiple" defaultValue={chapters.map((c) => c.id)} className="flex w-full flex-col gap-3">
      {chapters.map((chapter, idx) => {
        return (
          <AccordionItem
            key={chapter.id}
            value={chapter.id}
            className="overflow-hidden rounded-xl border border-border bg-card"
          >
            <AccordionTrigger className="px-4 py-3 hover:no-underline">
              <div className="flex flex-1 items-center gap-3 text-left">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">
                  {idx + 1}
                </span>
                <p className="text-sm font-medium leading-tight">{chapter.title}</p>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <ul className="flex flex-col gap-1">
                {chapter.lessons.map((lesson) => {
                  return (
                    <li
                        key={lesson.id}
                        className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-secondary"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectLesson(lesson)}
                          className="flex flex-1 items-center gap-3 text-left"
                        >
                          <span className="flex-1">
                            <span className="block text-sm font-medium leading-tight hover:text-primary">{lesson.title}</span>
                          </span>
                          {lesson.completed ? (
                            <CheckCircle2 className="size-5 shrink-0 text-chart-3" />
                          ) : (
                            <Circle className="size-5 shrink-0 text-muted-foreground/40" />
                          )}
                        </button>
                      {onCompleteLesson && !lesson.completed && (
                        <Button size="sm" variant="ghost" onClick={() => onCompleteLesson(lesson.id)}>
                          <PlayCircle className="size-4" /> Terminer
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ul>
              {onOpenQuiz && (
                <Button size="sm" variant="outline" className="mt-3" onClick={() => onOpenQuiz(chapter.id)}>
                  <ListChecks className="size-4" /> Quiz du chapitre
                </Button>
              )}
            </AccordionContent>
          </AccordionItem>
        )
      })}
    </Accordion>
  )
}

/** Shared review list with avatar initials and star ratings. */
export function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return <p className="text-sm text-muted-foreground">Aucun avis pour le moment.</p>
  }
  return (
    <div className="flex flex-col gap-4">
      {reviews.map((r) => (
        <div key={r.id} className="flex gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
            {r.author?.charAt(0)?.toUpperCase() ?? "?"}
          </span>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{r.author}</span>
              <span className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={i < r.rating ? "size-3.5 fill-chart-4 text-chart-4" : "size-3.5 text-muted-foreground/30"} />
                ))}
              </span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{r.comment}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

/** Shared lesson body renderer for the lesson preview dialog. */
export function LessonDialogBody({ lesson }: { lesson: Lesson | null }) {
  if (!lesson) return null

  if (lesson.type === "VIDEO") {
    return lesson.url ? (
      <video src={lesson.url} controls className="aspect-video w-full rounded-lg bg-black" />
    ) : (
      <EmptyMedia label="Aucune vidéo disponible pour cette leçon." />
    )
  }

  if (lesson.type === "PDF") {
    return lesson.url ? (
      <iframe src={lesson.url} title={lesson.title} className="h-[70vh] w-full rounded-lg border border-border" />
    ) : (
      <EmptyMedia label="Aucun document disponible pour cette leçon." />
    )
  }

  return lesson.content ? (
    <div className="max-h-[70vh] overflow-y-auto whitespace-pre-wrap text-pretty text-sm leading-relaxed text-foreground">
      {lesson.content}
    </div>
  ) : (
    <EmptyMedia label="Aucun contenu disponible pour cette leçon." />
  )
}

function EmptyMedia({ label }: { label: string }) {
  return (
    <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-border bg-secondary/30">
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  )
}
