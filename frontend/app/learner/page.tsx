"use client"

import useSWR from "swr"
import Link from "next/link"
import { useTranslation } from "react-i18next"
import { Award, BookOpen, Clock, Flame, GraduationCap, CalendarClock, Zap, Target, TrendingUp, Trophy, ChevronRight } from "lucide-react"
import { PomodoroTimer } from "@/components/pomodoro-timer"
import { analyticsApi, activityApi, courseApi, type LearnerDashboard, type LearnerOverview } from "@/lib/api"
import { ActivityHeatmap, WorkCalendar, ScoreHistoryChart, ScoreDistributionChart } from "@/components/activity-views"
import { DashboardGate } from "@/components/dashboard-gate"
import { PageHeader } from "@/components/page-header"
import { StatCard } from "@/components/stat-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Line, LineChart } from "recharts"
import { PolarAngleAxis, PolarGrid, Radar, RadarChart } from "recharts"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import "@/lib/i18n"

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
}

export default function LearnerDashboardPage() {
  const { t } = useTranslation()
  const { data, isLoading, error, mutate } = useSWR("learner-dashboard", () => analyticsApi.learnerDashboard())

  return (
    <DashboardGate isLoading={isLoading} error={error} data={data} onRetry={() => mutate()}>
      {(data) => <LearnerDashboardContent data={data} />}
    </DashboardGate>
  )
}

function LearnerDashboardContent({ data }: { data: LearnerDashboard }) {
  const { t } = useTranslation()
  const weekTotal = data.weeklyActivity.reduce((sum, d) => sum + d.minutes, 0)
  const goalPct = Math.min(100, Math.round((weekTotal / data.weeklyGoalMinutes) * 100))

  const { data: overview } = useSWR("learner-overview", () => analyticsApi.learnerOverview())
  const { data: activity } = useSWR("learner-activity-30", () => analyticsApi.learnerActivity(30))
  const { data: quizHistory } = useSWR("learner-quiz-history", () => analyticsApi.learnerQuizHistory(90, 20))
  const { data: xpHistory } = useSWR("learner-xp-history", () => analyticsApi.learnerXpHistory(30))
  const { data: achievements } = useSWR("learner-achievements", () => analyticsApi.learnerAchievements())
  const { data: courseHeatmap } = useSWR("learner-course-heatmap", () => activityApi.learnerHeatmap())
  const { data: quizHeatmap } = useSWR("learner-quiz-heatmap", () => activityApi.learnerQuizHeatmap())
  const { data: scoreHistory } = useSWR("learner-score-history", () => activityApi.scoreHistory())

  const nextLevelXp = (overview?.level ?? 1) * 100
  const xpInLevel = overview?.totalXp ?? 0
  const xpProgress = Math.min(100, Math.round(((xpInLevel % 100) / 100) * 100))

  return (
    <div className="space-y-6">
      <PageHeader title={t("learnerDashboard.title")} description={t("learnerDashboard.description")} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label={t("learnerDashboard.enrolledCourses")} value={data.enrolledCourses} icon={BookOpen} />
        <StatCard label={t("learnerDashboard.completedCourses")} value={data.completedCourses} icon={GraduationCap} />
        <StatCard label={t("learnerDashboard.hoursLearned")} value={`${data.hoursLearned}h`} icon={Clock} />
        <StatCard label={t("learnerDashboard.streak")} value={`${data.streakDays} ${t("learnerDashboard.streakValue", { count: data.streakDays })}`} icon={Flame} hint={t("learnerDashboard.continueHint")} />
        <StatCard label={t("learnerDashboard.level")} value={overview?.level ?? 1} icon={Zap} hint={`${overview?.totalXp ?? 0} XP`} />
      </div>

      {overview && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4 mb-3">
              <div className="flex items-center gap-2">
                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Zap className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-medium">{t("learnerDashboard.level")} {overview.level}</p>
                  <p className="text-xs text-muted-foreground">{overview.totalXp} {t("learnerDashboard.xptotal")}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Flame className="size-4 text-orange-500" />
                <span className="text-sm">{t("learnerDashboard.streakLabel", { current: overview.currentStreak, longest: overview.longestStreak })}</span>
              </div>
              <div className="flex items-center gap-2">
                <Target className="size-4 text-green-500" />
                <span className="text-sm">{t("learnerDashboard.avgScore", { score: overview.averageQuizScore.toFixed(0) })}</span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="size-4 text-yellow-500" />
                <span className="text-sm">{t("learnerDashboard.bestScoreLabel", { score: overview.bestQuizScore.toFixed(0) })}</span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{t("learnerDashboard.xpToNext", { level: overview.level + 1 })}</span>
                <span>{xpInLevel % 100} / {nextLevelXp}</span>
              </div>
              <Progress value={xpProgress} className="h-2" />
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="activity" className="w-full">
        <TabsList>
          <TabsTrigger value="activity">{t("learnerDashboard.activity")}</TabsTrigger>
          <TabsTrigger value="quizzes">{t("learnerDashboard.quizzes")}</TabsTrigger>
          <TabsTrigger value="courses">{t("nav.myCourses")}</TabsTrigger>
          <TabsTrigger value="achievements">{t("learnerDashboard.achievements")}</TabsTrigger>
        </TabsList>

        <TabsContent value="activity" className="space-y-6 mt-4">
          <div className="grid gap-6 lg:grid-cols-2">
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

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("learnerDashboard.activity30")}</CardTitle>
              </CardHeader>
              <CardContent>
                {activity && activity.length > 0 ? (
                  <ChartContainer
                    config={{ minutesSpent: { label: "Minutes", color: "var(--chart-1)" } }}
                    className="h-56 w-full"
                  >
                    <BarChart data={activity}>
                      <CartesianGrid vertical={false} />
                      <XAxis
                        dataKey="date"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tick={{ fontSize: 10 }}
                        tickFormatter={(v: string) => v.slice(5)}
                        interval={4}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="minutesSpent" fill="var(--color-minutesSpent)" radius={3} />
                    </BarChart>
                  </ChartContainer>
                ) : (
                  <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
                    {t("learnerDashboard.noActivity")}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex flex-col gap-6">
              <PomodoroTimer />
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{t("learnerDashboard.weeklyGoal")}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center justify-center gap-4 py-4">
                  <div className="relative flex size-32 items-center justify-center">
                    <svg className="size-32 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="var(--muted)" strokeWidth="8" />
                      <circle
                        cx="50" cy="50" r="42" fill="none" stroke="var(--chart-1)"
                        strokeWidth="8" strokeLinecap="round"
                        strokeDasharray={`${(goalPct / 100) * 2 * Math.PI * 42} ${2 * Math.PI * 42}`}
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-3xl font-semibold tracking-tight">{goalPct}%</span>
                      <span className="text-xs text-muted-foreground">{t("learnerDashboard.achieved")}</span>
                    </div>
                  </div>
                  <p className="text-center text-xs text-muted-foreground">
                    {t("learnerDashboard.thisWeek", { current: weekTotal, goal: data.weeklyGoalMinutes })}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {xpHistory && xpHistory.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("learnerDashboard.xpEarned")}</CardTitle>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{ amount: { label: "XP", color: "var(--chart-3)" } }}
                  className="h-48 w-full"
                >
                  <BarChart data={xpHistory.reduce<Record<string, { date: string; amount: number }>>((acc, x) => {
                    const key = x.date
                    if (!acc[key]) acc[key] = { date: key, amount: 0 }
                    acc[key].amount += x.amount
                    return acc
                  }, []) as { date: string; amount: number }[]}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="date" tickLine={false} axisLine={false}
                      tick={{ fontSize: 10 }} tickFormatter={(v: string) => v.slice(5)} interval={4} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="amount" fill="var(--color-amount)" radius={3} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <ScoreHistoryChart data={scoreHistory} loading={!scoreHistory} />
            <ScoreDistributionChart data={scoreHistory} loading={!scoreHistory} />
          </div>
        </TabsContent>

        <TabsContent value="quizzes" className="space-y-6 mt-4">
          <div className="grid gap-6 lg:grid-cols-2">
            {quizHistory && quizHistory.length > 0 && (
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-base">{t("learnerDashboard.quizScore")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ChartContainer
                    config={{ scorePercent: { label: "Score %", color: "var(--chart-2)" } }}
                    className="h-56 w-full"
                  >
                    <LineChart data={quizHistory}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="attemptedAt" tickLine={false} axisLine={false}
                        tick={{ fontSize: 10 }}
                        tickFormatter={(v: string) => formatDate(v)}
                        interval={Math.max(0, Math.floor(quizHistory.length / 6))} />
                      <YAxis domain={[0, 100]} tickLine={false} axisLine={false}
                        tick={{ fontSize: 10 }} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Line type="monotone" dataKey="scorePercent"
                        stroke="var(--color-scorePercent)" strokeWidth={2}
                        dot={{ r: 3 }} activeDot={{ r: 5 }} />
                    </LineChart>
                  </ChartContainer>
                </CardContent>
              </Card>
            )}
          </div>

          {quizHistory && quizHistory.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("learnerDashboard.quizHistory")}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {quizHistory.slice(0, 15).map((q) => (
                    <div key={q.id}
                      className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{q.quizTitle}</p>
                        <p className="truncate text-xs text-muted-foreground">{q.courseTitle}</p>
                      </div>
                      <div className="ml-4 flex items-center gap-3 shrink-0">
                        <span className={`text-sm font-semibold ${q.passed ? "text-green-500" : "text-red-500"}`}>
                          {q.scorePercent.toFixed(0)}%
                        </span>
                        <Badge variant={q.passed ? "default" : "destructive"} className="text-xs">
                          {q.passed ? t("learnerDashboard.passed") : t("learnerDashboard.failed")}
                        </Badge>
                        <span className="text-xs text-muted-foreground">{formatDateTime(q.attemptedAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {(!quizHistory || quizHistory.length === 0) && (
            <Card>
              <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
                <Target className="size-12 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">{t("learnerDashboard.noQuizzes")}</p>
                <Button variant="outline" asChild>
                  <Link href="/learner/courses">{t("learnerDashboard.exploreCourses")}</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="courses" className="space-y-6 mt-4">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-base">{t("learnerDashboard.skillMastery")}</CardTitle>
              </CardHeader>
              <CardContent>
                {data.skillsByCategory.length > 0 ? (
                  <ChartContainer
                    config={{ mastery: { label: "Maîtrise", color: "var(--chart-2)" } }}
                    className="mx-auto aspect-square h-60"
                  >
                    <RadarChart data={data.skillsByCategory}>
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <PolarGrid />
                      <PolarAngleAxis dataKey="category" />
                      <Radar dataKey="mastery" fill="var(--color-mastery)" fillOpacity={0.5} stroke="var(--color-mastery)" />
                    </RadarChart>
                  </ChartContainer>
                ) : (
                  <div className="flex h-60 items-center justify-center text-sm text-muted-foreground">
                    {t("learnerDashboard.notEnoughData")}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("learnerDashboard.continueLearning")}</CardTitle>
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
                  <Link href="/learner/courses">{t("learnerDashboard.viewAllCourses")}</Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("learnerDashboard.upcomingDeadlines")}</CardTitle>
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
                    <Badge variant="secondary" className="ml-auto shrink-0">{formatDate(d.dueDate)}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="achievements" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {t("learnerDashboard.unlocked")}
                {achievements && <span className="ml-2 text-sm font-normal text-muted-foreground">({achievements.length})</span>}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {achievements && achievements.length > 0 ? achievements.map((a) => (
                <div key={a.id} className="flex items-center gap-3 rounded-lg border border-border p-4">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-chart-4/15 text-chart-4">
                    <Award className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{a.label}</p>
                    <p className="text-xs text-muted-foreground">{a.description}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground/60">{formatDate(a.earnedAt)}</p>
                  </div>
                </div>
              )) : (
                <div className="col-span-full flex flex-col items-center gap-4 py-12 text-center">
                  <Award className="size-12 text-muted-foreground/40" />
                  <p className="text-sm text-muted-foreground">{t("learnerDashboard.noAchievements")}</p>
                  <p className="text-xs text-muted-foreground/60">{t("learnerDashboard.achievementHint")}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
