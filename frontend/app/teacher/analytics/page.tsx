"use client"

import { useState } from "react"
import useSWR from "swr"
import { useAuth } from "@/components/auth-provider"
import { Sparkles } from "lucide-react"
import { courseApi, analyticsApi, quizApi, type Quiz } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"

/** Aggregate every quiz of a course by walking its chapters' quizzes. */
async function fetchCourseQuizzes(courseId: string): Promise<Quiz[]> {
  const chapters = (await courseApi.getCourseOutline(courseId, "teacher")) ?? []
  const lists = await Promise.all(chapters.map((ch) => quizApi.getChapterQuizzes(ch.id)))
  return lists.filter((quiz): quiz is Quiz => Boolean(quiz))
}

function failTone(rate: number) {
  if (rate >= 50) return "text-destructive"
  if (rate >= 25) return "text-chart-4"
  return "text-muted-foreground"
}

export default function TeacherAnalyticsPage() {
  const { user } = useAuth()
  const { data: coursesData } = useSWR(["teacher-courses", user?.id, 0], () => courseApi.listTeacherCourses(0))
  const courses = coursesData?.content ?? []
  const [courseId, setCourseId] = useState<string>("")
  const selectedCourse = courseId || courses?.[0]?.id || ""

  const { data: courseStats } = useSWR(selectedCourse ? ["course-analytics", selectedCourse] : null, () =>
    quizApi.getCourseAnalytics(selectedCourse),
  )
  const { data: quizzes } = useSWR(selectedCourse ? ["course-quizzes", selectedCourse] : null, () =>
    fetchCourseQuizzes(selectedCourse),
  )

  const [quizId, setQuizId] = useState<string>("")
  const selectedQuiz = quizId || quizzes?.[0]?.id || ""

  const { data: difficulties, isLoading } = useSWR(selectedQuiz ? ["difficulties", selectedQuiz] : null, () =>
    analyticsApi.teacherQuizDifficulties(selectedQuiz),
  )

  return (
    <div>
      <PageHeader
        title="Analyse des difficultés"
        description="Outil IA : repérez les questions où vos élèves échouent le plus, par cours et par quiz."
        action={
          <Select value={selectedCourse} onValueChange={(v) => { setCourseId(v); setQuizId("") }}>
            <SelectTrigger className="w-56">
              <SelectValue placeholder="Choisir un cours" />
            </SelectTrigger>
            <SelectContent>
              {(courses ?? []).map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Score moyen</p><p className="text-2xl font-semibold">{Math.round(courseStats?.averageScore ?? 0)}%</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Tentatives</p><p className="text-2xl font-semibold">{courseStats?.submissionCount ?? 0}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Taux de réussite</p><p className="text-2xl font-semibold">{Math.round(courseStats?.passRate ?? 0)}%</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="size-4 text-primary" /> Questions les plus difficiles
            </CardTitle>
            <CardDescription>Analyse IA du taux d&apos;échec par question.</CardDescription>
          </div>
          {(quizzes ?? []).length > 0 && (
            <Select value={selectedQuiz} onValueChange={setQuizId}>
              <SelectTrigger className="w-full sm:w-56">
                <SelectValue placeholder="Choisir un quiz" />
              </SelectTrigger>
              <SelectContent>
                {(quizzes ?? []).map((q) => (
                  <SelectItem key={q.id} value={q.id}>{q.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </CardHeader>
        <CardContent>
          {(quizzes ?? []).length === 0 ? (
            <Empty className="py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Sparkles className="size-5" />
                </EmptyMedia>
                <EmptyTitle>Aucun quiz à analyser</EmptyTitle>
                <EmptyDescription>Créez des quiz dans ce cours pour obtenir une analyse des difficultés.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : isLoading ? (
            <div className="flex justify-center py-10"><Spinner className="size-5 text-primary" /></div>
          ) : (
            <div className="flex flex-col gap-4">
              {(difficulties ?? []).map((d) => (
                <div key={d.questionId} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-pretty">{d.text}</span>
                    <span className={`shrink-0 font-medium ${failTone(d.failRate)}`}>{d.failRate}% d&apos;échec</span>
                  </div>
                  <Progress value={d.failRate} />
                </div>
              ))}
              {(difficulties ?? []).length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">Pas encore assez de données pour ce quiz.</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
