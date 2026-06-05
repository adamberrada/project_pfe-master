"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import useSWR, { mutate } from "swr"
import { useAuth } from "@/components/auth-provider"
import {
  BookOpen,
  Clock,
  GraduationCap,
  Heart,
  Lock,
  Star,
  Tag,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { analyticsApi, courseApi, quizApi, type Quiz } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Textarea } from "@/components/ui/textarea"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { QuizRunner } from "@/components/quiz-runner"
import { ReviewList } from "@/components/course-display"
import { StarRating } from "@/components/star-rating"
import { CoursePlayer } from "@/components/course-player"

const levelLabels = { BEGINNER: "Débutant", INTERMEDIATE: "Intermédiaire", ADVANCED: "Avancé" }

export default function LearnerCourseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const { data: course, error, isLoading } = useSWR(["course", id], () => courseApi.getPublicCourse(id))
  const { data: progressData } = useSWR(
    id ? ["course-progress", id] : null,
    () => courseApi.getCourseProgress(id),
    { revalidateOnFocus: false },
  )
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState("")
  const [busy, setBusy] = useState(false)
  const myReview = course?.reviews?.find((r) => r.learnerId === user?.id)

  useEffect(() => {
    if (myReview) {
      setRating(myReview.rating)
      setComment(myReview.comment)
    }
  }, [myReview?.id])

  if (error) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <p className="text-lg font-medium">Impossible de charger ce cours</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Vérifiez que le service cours (port 8082) est démarré, ou réessayez plus tard.
        </p>
      </div>
    )
  }

  if (isLoading || !course) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  const refresh = () => mutate(["course", id])

  async function handleEnroll() {
    setBusy(true)
    try {
      if (course.enrolled) {
        await courseApi.unenroll(course.id)
        toast.success("Désinscription effectuée")
      } else {
        await courseApi.enroll(course.id)
        toast.success("Inscription réussie")
      }
      refresh()
      mutate((key) => Array.isArray(key) && key[0] === "learner-courses" && key[1] === user?.id)
      mutate((key) => Array.isArray(key) && key[0] === "public-courses")
      mutate("learner-dashboard", analyticsApi.learnerDashboard())
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  async function handleFavorite() {
    try {
      await courseApi.favorite(course.id)
      toast.success(course.favorite ? "Retiré des favoris" : "Ajouté aux favoris")
      refresh()
    } catch {
      toast.error("Action impossible")
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      if (myReview) {
        await courseApi.updateReview(course.id, myReview.id, { rating, comment })
        toast.success("Avis mis à jour")
      } else {
        await courseApi.review(course.id, { rating, comment })
        toast.success("Avis publié")
      }
      setComment("")
      refresh()
    } catch {
      toast.error("Impossible de publier l'avis")
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteReview() {
    if (!myReview) return
    setBusy(true)
    try {
      await courseApi.deleteReview(course.id, myReview.id)
      toast.success("Avis supprimé")
      setRating(5)
      setComment("")
      refresh()
    } catch {
      toast.error("Impossible de supprimer l'avis")
    } finally {
      setBusy(false)
    }
  }

  const hasChapters = (course.chapters ?? []).length > 0

  return (
    <div className="mx-auto max-w-6xl">
      {/* ===== HERO ===== */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="relative aspect-[21/9] w-full bg-gradient-to-br from-primary/25 via-accent/20 to-secondary">
          {course.thumbnailUrl ? (
            <img
              src={course.thumbnailUrl || "/placeholder.svg"}
              alt={course.title}
              className="absolute inset-0 size-full object-cover"
              crossOrigin="anonymous"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <GraduationCap className="size-20 text-primary/20" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/40 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-primary/80 text-primary-foreground backdrop-blur-sm">{levelLabels[course.level]}</Badge>
              {course.category && <Badge variant="secondary" className="backdrop-blur-sm">{course.category}</Badge>}
            </div>
            <h1 className="mt-3 text-balance text-2xl font-bold tracking-tight md:text-4xl">{course.title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground/90 line-clamp-2">{course.description}</p>

            {/* Quick actions under hero */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button size="sm" onClick={handleEnroll} disabled={busy} variant={course.enrolled ? "outline" : "default"} className="shadow-sm">
                {busy && <Spinner className="size-4" />}
                {course.enrolled ? "Se désinscrire" : "S'inscrire"}
              </Button>
              <Button size="sm" variant="ghost" onClick={handleFavorite}>
                <Heart className={course.favorite ? "size-4 fill-destructive text-destructive" : "size-4"} />
                {course.favorite ? "Favori" : "Favoris"}
              </Button>
            </div>
          </div>
        </div>

        {/* Hero stats bar */}
        <div className="flex flex-wrap items-center gap-6 border-t border-border px-6 py-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Star className="size-4 fill-chart-4 text-chart-4" />
            {course.rating > 0 ? course.rating.toFixed(1) : "—"}
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="size-4" />
            {course.studentsCount} étudiants
          </span>
          <span className="flex items-center gap-1.5">
            <BookOpen className="size-4" />
            {course.lessonsCount} leçons
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="size-4" />
            {course.durationHours} h
          </span>
          {typeof course.progress === "number" && (
            <span className="flex items-center gap-2 ml-auto">
              <span className="text-xs">Progression</span>
              <Progress value={course.progress} className="h-2 w-24" />
              <span className="text-xs font-medium">{course.progress}%</span>
            </span>
          )}
        </div>
      </div>

      {/* ===== TABS ===== */}
      <Tabs defaultValue={hasChapters ? "content" : "about"} className="mt-8">
        <TabsList className="h-11 gap-1 rounded-xl bg-muted/60 p-1">
          <TabsTrigger value="about" className="rounded-lg px-5 text-sm">À propos</TabsTrigger>
          {hasChapters && <TabsTrigger value="content" className="rounded-lg px-5 text-sm">Contenu du cours</TabsTrigger>}
          <TabsTrigger value="reviews" className="rounded-lg px-5 text-sm">Avis</TabsTrigger>
        </TabsList>

        {/* ---- TAB: À propos ---- */}
        <TabsContent value="about" className="mt-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="flex flex-col gap-6 lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-pretty leading-relaxed text-muted-foreground">{course.description}</p>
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

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Formateur</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                  <div className="flex size-12 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-accent/20">
                    <GraduationCap className="size-6 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">{course.teacher}</p>
                    <p className="text-sm text-muted-foreground">Enseignant</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar stats */}
            <div className="lg:col-span-1">
              <Card className="lg:sticky lg:top-24">
                <CardContent className="flex flex-col gap-5 pt-6">
                  <div className="grid grid-cols-2 gap-3">
                    <Stat icon={<Star className="size-4 fill-chart-4 text-chart-4" />} label="Note" value={course.rating > 0 ? course.rating.toFixed(1) : "—"} />
                    <Stat icon={<Users className="size-4" />} label="Étudiants" value={String(course.studentsCount)} />
                    <Stat icon={<BookOpen className="size-4" />} label="Leçons" value={String(course.lessonsCount)} />
                    <Stat icon={<Clock className="size-4" />} label="Durée" value={`${course.durationHours} h`} />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* ---- TAB: Contenu du cours ---- */}
        {hasChapters && (
          <TabsContent value="content" className="mt-6">
            <CoursePlayer course={course} onComplete={refresh} />
          </TabsContent>
        )}

        {/* ---- TAB: Avis ---- */}
        <TabsContent value="reviews" className="mt-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Star className="size-4 text-chart-4" /> Avis des étudiants
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ReviewList reviews={course.reviews ?? []} />
                </CardContent>
              </Card>
            </div>

            {course.enrolled && (
              <div className="lg:col-span-1">
                <Card className="lg:sticky lg:top-24">
                  <CardHeader>
                    <CardTitle className="text-base">Laisser un avis</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {progressData && !progressData.canReview ? (
                      <div className="flex flex-col items-center gap-3 py-4 text-center">
                        <Lock className="size-8 text-muted-foreground/50" />
                        <div>
                          <p className="text-sm font-medium">Progression insuffisante</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Vous devez avoir terminé au moins 80% du cours pour laisser un avis.
                            Actuellement : {Math.round(progressData.progress)}%
                          </p>
                        </div>
                        <Progress value={progressData.progress} className="h-2 w-full" />
                      </div>
                    ) : (
                      <form onSubmit={submitReview} className="flex flex-col gap-4">
                        <StarRating rating={rating} onRate={setRating} />
                        <Textarea placeholder="Partagez votre expérience..." value={comment} onChange={(e) => setComment(e.target.value)} required />
                        <div className="flex gap-2">
                          <Button type="submit" disabled={busy} className="flex-1">
                            {myReview ? "Mettre à jour" : "Publier"}
                          </Button>
                          {myReview && (
                            <Button type="button" variant="outline" disabled={busy} onClick={handleDeleteReview}>
                              Supprimer
                            </Button>
                          )}
                        </div>
                      </form>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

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
