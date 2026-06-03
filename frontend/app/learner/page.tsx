"use client"

import useSWR from "swr"
import Link from "next/link"
import { Award, BookOpen, Clock, Flame, GraduationCap, CalendarClock } from "lucide-react"
import { PomodoroTimer } from "@/components/pomodoro-timer"
import { analyticsApi, type LearnerDashboard } from "@/lib/api"
import { DashboardGate } from "@/components/dashboard-gate"
import { PageHeader } from "@/components/page-header"
import { StatCard } from "@/components/stat-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
} from "recharts"

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
}

export default function LearnerDashboardPage() {
  const { data, isLoading, error, mutate } = useSWR("learner-dashboard", () => analyticsApi.learnerDashboard())

  return (
    <DashboardGate isLoading={isLoading} error={error} data={data} onRetry={() => mutate()}>
      {(data) => <LearnerDashboardContent data={data} />}
    </DashboardGate>
  )
}

function LearnerDashboardContent({ data }: { data: LearnerDashboard }) {
  const weekTotal = data.weeklyActivity.reduce((sum, d) => sum + d.minutes, 0)
  const goalPct = Math.min(100, Math.round((weekTotal / data.weeklyGoalMinutes) * 100))

  return (
    <div>
      <PageHeader title="Tableau de bord" description="Suivez votre progression d'apprentissage." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Cours inscrits" value={data.enrolledCourses} icon={BookOpen} />
        <StatCard label="Cours terminés" value={data.completedCourses} icon={GraduationCap} />
        <StatCard label="Heures apprises" value={`${data.hoursLearned}h`} icon={Clock} />
        <StatCard label="Série en cours" value={`${data.streakDays} jours`} icon={Flame} hint="Continuez comme ça !" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Activité de la semaine</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{ minutes: { label: "Minutes", color: "var(--chart-1)" } }}
              className="h-64 w-full"
            >
              <BarChart data={data.weeklyActivity}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="minutes" fill="var(--color-minutes)" radius={6} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <PomodoroTimer />
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Objectif hebdomadaire</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center gap-4 py-4">
              <div className="relative flex size-32 items-center justify-center">
                <svg className="size-32 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="var(--muted)" strokeWidth="8" />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="var(--chart-1)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${(goalPct / 100) * 2 * Math.PI * 42} ${2 * Math.PI * 42}`}
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-3xl font-semibold tracking-tight">{goalPct}%</span>
                  <span className="text-xs text-muted-foreground">de l&apos;objectif</span>
                </div>
              </div>
              <p className="text-center text-xs text-muted-foreground">
                {weekTotal} / {data.weeklyGoalMinutes} min cette semaine
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Maîtrise par domaine</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{ mastery: { label: "Maîtrise", color: "var(--chart-2)" } }}
              className="mx-auto aspect-square h-60"
            >
              <RadarChart data={data.skillsByCategory}>
                <ChartTooltip content={<ChartTooltipContent />} />
                <PolarGrid />
                <PolarAngleAxis dataKey="category" />
                <Radar
                  dataKey="mastery"
                  fill="var(--color-mastery)"
                  fillOpacity={0.5}
                  stroke="var(--color-mastery)"
                />
              </RadarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Continuer l&apos;apprentissage</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {data.recentCourses.map((c) => (
              <div key={c.id} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/learner/courses/${c.id}`} className="text-sm font-medium hover:text-primary">
                    {c.title}
                  </Link>
                  <span className="text-xs text-muted-foreground">{c.progress}%</span>
                </div>
                <Progress value={c.progress} />
              </div>
            ))}
            <Button variant="outline" asChild className="mt-2">
              <Link href="/learner/courses">Voir tous mes cours</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Échéances à venir</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {data.deadlines.map((d) => (
              <div key={d.id} className="flex items-start gap-3 rounded-md border border-border p-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <CalendarClock className="size-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{d.task}</p>
                  <p className="truncate text-xs text-muted-foreground">{d.courseTitle}</p>
                </div>
                <Badge variant="secondary" className="ml-auto shrink-0">
                  {formatDate(d.dueDate)}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Accomplissements récents</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.achievements.map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded-lg border border-border p-4">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-chart-4/15 text-chart-4">
                  <Award className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground">{a.description}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
