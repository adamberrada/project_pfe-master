"use client"

import { useState } from "react"
import Link from "next/link"
import { mutate } from "swr"
import { ArrowRight, BookOpen, Check, Heart, LogOut, Plus, Star, Users } from "lucide-react"
import { toast } from "sonner"
import { analyticsApi, courseApi, type Course } from "@/lib/api"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

const levelLabels: Record<Course["level"], string> = {
  BEGINNER: "Débutant",
  INTERMEDIATE: "Intermédiaire",
  ADVANCED: "Avancé",
}

const statusVariant: Record<Course["status"], "default" | "secondary" | "outline" | "destructive"> = {
  DRAFT: "outline",
  SUBMITTED: "secondary",
  PUBLISHED: "default",
  ARCHIVED: "outline",
  REJECTED: "destructive",
}

const statusLabels: Record<Course["status"], string> = {
  DRAFT: "Brouillon",
  SUBMITTED: "En attente",
  PUBLISHED: "Publié",
  ARCHIVED: "Archivé",
  REJECTED: "Rejeté",
}

export function CourseCard({
  course,
  href,
  showStatus,
  enrollable,
  favoriteable,
  showUnenroll,
}: {
  course: Course
  href: string
  showStatus?: boolean
  /** When true, shows a "Suivre le cours" action that enrolls the learner. */
  enrollable?: boolean
  /** When true, the heart icon is clickable to toggle favorite. */
  favoriteable?: boolean
  /** When true, shows a "Se désinscrire" button for enrolled courses. */
  showUnenroll?: boolean
}) {
  const [busy, setBusy] = useState(false)
  const [enrolled, setEnrolled] = useState(!!course.enrolled)
  const [favorite, setFavorite] = useState(!!course.favorite)

  async function handleEnroll(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    setBusy(true)
    try {
      await courseApi.enroll(course.id)
      setEnrolled(true)
      toast.success(`"${course.title}" ajouté à vos cours`)
      mutate((key) => Array.isArray(key) && key[0] === "learner-courses")
      mutate((key) => Array.isArray(key) && key[0] === "public-courses")
      mutate("learner-dashboard", analyticsApi.learnerDashboard())
    } catch {
      toast.error("Inscription impossible")
    } finally {
      setBusy(false)
    }
  }

  async function handleUnenroll(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    setBusy(true)
    try {
      await courseApi.unenroll(course.id)
      setEnrolled(false)
      toast.success(`"${course.title}" retiré de vos cours`)
      mutate((key) => Array.isArray(key) && key[0] === "learner-courses")
      mutate((key) => Array.isArray(key) && key[0] === "public-courses")
      mutate("learner-dashboard", analyticsApi.learnerDashboard())
    } catch {
      toast.error("Désinscription impossible")
    } finally {
      setBusy(false)
    }
  }

  async function handleFavorite(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    try {
      await courseApi.favorite(course.id)
      const next = !favorite
      setFavorite(next)
      toast.success(next ? "Ajouté aux favoris" : "Retiré des favoris")
      mutate((key) => Array.isArray(key) && (key[0] === "learner-courses" || key[0] === "public-courses"))
    } catch {
      toast.error("Action impossible")
    }
  }

  return (
    <Card className="group flex h-full flex-col overflow-hidden pt-0 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg">
      <div className="relative flex h-36 items-center justify-center overflow-hidden bg-gradient-to-br from-primary/15 via-accent/10 to-primary/5">
        <Link href={href} className="absolute inset-0 flex items-center justify-center">
          {course.thumbnailUrl ? (
            <img src={course.thumbnailUrl} alt="" className="absolute inset-0 size-full object-cover" crossOrigin="anonymous" />
          ) : (
            <BookOpen className="size-12 text-primary/40 transition-transform duration-300 group-hover:scale-110" />
          )}
        </Link>
        <Badge variant="secondary" className="absolute left-3 top-3 text-xs shadow-sm">
          {levelLabels[course.level]}
        </Badge>
        {favoriteable ? (
          <button
            type="button"
            onClick={handleFavorite}
            className="absolute right-3 top-3 z-10 flex size-7 items-center justify-center rounded-full bg-background/80 shadow-sm backdrop-blur transition-colors hover:bg-background"
            aria-label={favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
          >
            <Heart className={cn("size-4", favorite && "fill-destructive text-destructive")} />
          </button>
        ) : favorite ? (
          <span className="absolute right-3 top-3 flex size-7 items-center justify-center rounded-full bg-background/80 text-destructive shadow-sm backdrop-blur">
            <Heart className="size-4 fill-destructive" />
            <span className="sr-only">Cours en favori</span>
          </span>
        ) : null}
        {enrolled && (
          <Badge className="absolute bottom-3 left-3 gap-1 bg-primary text-xs text-primary-foreground shadow-sm">
            <Check className="size-3" /> Inscrit
          </Badge>
        )}
      </div>

      <CardContent className="flex flex-1 flex-col gap-2 px-5">
        <div className="flex items-center gap-2">
          {showStatus && (
            <Badge variant={statusVariant[course.status]} className="text-xs">
              {statusLabels[course.status]}
            </Badge>
          )}
          {course.category && (
            <span className="truncate text-xs font-medium text-primary">{course.category}</span>
          )}
        </div>

        <Link href={href} className="line-clamp-2 font-semibold leading-snug text-pretty hover:text-primary">
          {course.title}
        </Link>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{course.description}</p>

        {course.tags && course.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {course.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground"
              >
                {tag}
              </span>
            ))}
            {course.tags.length > 3 && (
              <span className="text-[11px] font-medium text-muted-foreground">+{course.tags.length - 3}</span>
            )}
          </div>
        )}

        <p className="mt-auto pt-1 text-xs text-muted-foreground">Par {course.teacher}</p>

        {typeof course.progress === "number" && enrolled && (
          <div className="mt-1">
            <div className="mb-1 flex justify-between text-xs text-muted-foreground">
              <span>Progression</span>
              <span className="font-medium text-foreground">{course.progress}%</span>
            </div>
            <Progress value={course.progress} />
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-col gap-3 border-t px-5 pt-4">
        <div className="flex w-full items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Star className="size-3.5 fill-chart-4 text-chart-4" />
            {course.rating > 0 ? course.rating.toFixed(1) : "—"}
          </span>
          <span className="flex items-center gap-1">
            <Users className="size-3.5" />
            {course.studentsCount}
          </span>
          <span className="flex items-center gap-1">
            <BookOpen className="size-3.5" />
            {course.lessonsCount} leçons
          </span>
        </div>

        {enrollable && (
          enrolled ? (
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href={href}>
                Continuer le cours <ArrowRight className="size-4" />
              </Link>
            </Button>
          ) : (
            <Button
              size="sm"
              className={cn("w-full", busy && "opacity-80")}
              onClick={handleEnroll}
              disabled={busy}
            >
              {busy ? <Spinner className="size-4" /> : <Plus className="size-4" />}
              Suivre le cours
            </Button>
          )
        )}
        {showUnenroll && enrolled && (
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-2 text-destructive hover:text-destructive"
            onClick={handleUnenroll}
            disabled={busy}
          >
            {busy ? <Spinner className="size-4" /> : <LogOut className="size-4" />}
            Se désinscrire
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
