"use client"

import useSWR from "swr"
import { useTranslation } from "react-i18next"
import { BookOpen, Star, Users, Percent, MessageSquare } from "lucide-react"
import { analyticsApi, activityApi, type TeacherDashboard } from "@/lib/api"
import { ActivityHeatmap, WorkCalendar } from "@/components/activity-views"
import { DashboardGate } from "@/components/dashboard-gate"
import { PageHeader } from "@/components/page-header"
import { StatCard } from "@/components/stat-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"
import "@/lib/i18n"

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
}

export default function TeacherDashboardPage() {
  const { t } = useTranslation()
  const { data, isLoading, error, mutate } = useSWR("teacher-dashboard", () => analyticsApi.teacherDashboard())

  return (
    <DashboardGate isLoading={isLoading} error={error} data={data} onRetry={() => mutate()}>
      {(data) => <TeacherDashboardContent data={data} />}
    </DashboardGate>
  )
}

function TeacherDashboardContent({ data }: { data: TeacherDashboard }) {
  const { t } = useTranslation()
  const totalRatings = data.ratingBreakdown.reduce((sum, r) => sum + r.count, 0)
  const { data: courseHeatmap } = useSWR("teacher-course-heatmap", () => activityApi.teacherHeatmap())
  const { data: quizHeatmap } = useSWR("teacher-quiz-heatmap", () => activityApi.teacherQuizHeatmap())

  return (
    <div>
      <PageHeader title={t("teacherDashboard.title")} description={t("teacherDashboard.description")} />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ActivityHeatmap
          courseHeatmap={courseHeatmap}
          quizHeatmap={quizHeatmap}
          loading={!courseHeatmap && !quizHeatmap}
        />
        <WorkCalendar
          courseHeatmap={courseHeatmap}
          quizHeatmap={quizHeatmap}
          loading={!courseHeatmap && !quizHeatmap}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t("teacherDashboard.coursesCreated")} value={data.totalCourses} icon={BookOpen} />
        <StatCard label={t("teacherDashboard.students")} value={data.totalStudents.toLocaleString()} icon={Users} />
        <StatCard label={t("teacherDashboard.avgRating")} value={data.avgRating.toFixed(1)} icon={Star} />
        <StatCard label={t("teacherDashboard.completionRate")} value={`${data.completionRate}%`} icon={Percent} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">{t("teacherDashboard.enrollmentTrend")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{ enrollments: { label: "Inscriptions", color: "var(--chart-1)" } }} className="h-64 w-full">
              <AreaChart data={data.enrollmentsTrend}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area dataKey="enrollments" type="monotone" stroke="var(--color-enrollments)" fill="var(--color-enrollments)" fillOpacity={0.2} />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("teacherDashboard.ratingDistribution")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 pt-2">
            {data.ratingBreakdown.map((r) => (
              <div key={r.stars} className="flex items-center gap-3">
                <span className="flex w-10 shrink-0 items-center gap-1 text-sm text-muted-foreground">
                  {r.stars}
                  <Star className="size-3 fill-chart-4 text-chart-4" />
                </span>
                <Progress value={totalRatings ? (r.count / totalRatings) * 100 : 0} className="flex-1" />
                <span className="w-12 shrink-0 text-right text-xs text-muted-foreground">{r.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("teacherDashboard.topCourses")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {data.topCourses.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
                <span className="text-sm font-medium">{c.title}</span>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="size-3.5" />{c.students}</span>
                  <Badge variant="secondary" className="gap-1">
                    <Star className="size-3 fill-chart-4 text-chart-4" />{c.rating.toFixed(1)}
                  </Badge>
                </div>
              </div>
            ))}
            <div className="mt-1 flex items-center gap-2 rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
              <MessageSquare className="size-4 text-primary" />
              {t("teacherDashboard.pendingReviews", { count: data.pendingReviews })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("teacherDashboard.recentEnrollments")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {data.recentEnrollments.map((e) => (
              <div key={e.id} className="flex items-center gap-3 rounded-md border border-border p-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                  {e.student.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{e.student}</p>
                  <p className="truncate text-xs text-muted-foreground">{e.course}</p>
                </div>
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">{formatDate(e.date)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
