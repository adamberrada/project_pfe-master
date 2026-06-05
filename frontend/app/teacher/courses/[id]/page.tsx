"use client"

import { useParams, useRouter } from "next/navigation"
import useSWR from "swr"
import { useAuth } from "@/components/auth-provider"
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Clock,
  GraduationCap,
  ListTree,
  Users,
} from "lucide-react"
import { courseApi } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Spinner } from "@/components/ui/spinner"
import { CourseContentEditor } from "@/components/course-content-editor"

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  DRAFT: { label: "Brouillon", variant: "outline" },
  SUBMITTED: { label: "En attente", variant: "secondary" },
  PUBLISHED: { label: "Publié", variant: "default" },
  ARCHIVED: { label: "Archivé", variant: "outline" },
  REJECTED: { label: "Rejeté", variant: "destructive" },
}

const levelLabels: Record<string, string> = {
  BEGINNER: "Débutant",
  INTERMEDIATE: "Intermédiaire",
  ADVANCED: "Avancé",
}

export default function ManageCoursePage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { user } = useAuth()
  const { data: coursesData, isLoading } = useSWR(["teacher-courses", user?.id, 0], () => courseApi.listTeacherCourses(0), { revalidateOnMount: true })
  const courses = coursesData?.content ?? []
  const course = courses?.find((c) => c.id === id)

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  if (!course) {
    return (
      <div className="flex flex-col items-center gap-4 py-20">
        <BookOpen className="size-12 text-muted-foreground/40" />
        <p className="text-lg font-medium">Cours introuvable</p>
        <Button variant="outline" onClick={() => router.push("/teacher/courses")}>
          <ArrowLeft className="size-4" /> Retour à mes cours
        </Button>
      </div>
    )
  }

  const isReadonly = course.status === "PUBLISHED" || course.status === "ARCHIVED"

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Back navigation */}
      <Button variant="ghost" size="sm" onClick={() => router.push("/teacher/courses")}>
        <ArrowLeft className="size-4" /> Retour à mes cours
      </Button>

      {/* Course header card */}
      <Card className="overflow-hidden border-border/60">
        <div className="h-1.5 w-full bg-gradient-to-r from-primary/60 via-primary to-primary/60" />
        <CardContent className="flex flex-col gap-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold leading-tight tracking-tight">{course.title}</h1>
                <Badge variant={statusConfig[course.status]?.variant ?? "outline"}>
                  {statusConfig[course.status]?.label ?? course.status}
                </Badge>
              </div>
              <p className="line-clamp-2 text-sm text-muted-foreground">{course.description}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm text-muted-foreground">
            {course.level && (
              <span className="flex items-center gap-1.5">
                <GraduationCap className="size-4" />
                {levelLabels[course.level] ?? course.level}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <ListTree className="size-4" />
              {course.chapters?.length ?? 0} chapitre{(course.chapters?.length ?? 0) > 1 ? "s" : ""}
            </span>
            <span className="flex items-center gap-1.5">
              <BookOpen className="size-4" />
              {course.lessonsCount} leçon{course.lessonsCount > 1 ? "s" : ""}
            </span>
            {course.durationHours > 0 && (
              <span className="flex items-center gap-1.5">
                <Clock className="size-4" />
                {course.durationHours}h
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Users className="size-4" />
              {course.studentsCount} inscrit{course.studentsCount > 1 ? "s" : ""}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Read-only alert */}
      {isReadonly && (
        <Alert variant="warning">
          <AlertTriangle className="size-4" />
          <AlertTitle>Contenu en lecture seule</AlertTitle>
          <AlertDescription>
            {course.status === "PUBLISHED"
              ? "Ce cours est publié. Archivez-le d'abord pour pouvoir modifier le contenu."
              : "Ce cours est archivé. Les apprenants inscrits ne peuvent plus terminer les leçons."}
          </AlertDescription>
        </Alert>
      )}

      <CourseContentEditor courseId={id} />
    </div>
  )
}
