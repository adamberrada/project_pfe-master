"use client"

import useSWR from "swr"
import { useTranslation } from "react-i18next"
import { Users, BookOpen, Clock, UserPlus, Activity, Zap, DollarSign } from "lucide-react"
import { adminUserApi, analyticsApi, courseApi, activityApi, request, type PlatformSummary } from "@/lib/api"
import { ActivityHeatmap, WorkCalendar } from "@/components/activity-views"
import { DashboardGate } from "@/components/dashboard-gate"
import { PageHeader } from "@/components/page-header"
import { AdminStatCard } from "@/components/admin/admin-stat-card"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { CartesianGrid, XAxis, YAxis, Cell, Pie, PieChart, Area, AreaChart } from "recharts"
import "@/lib/i18n"

const roleConfig = {
  count: { label: "Utilisateurs" },
} satisfies ChartConfig

const growthConfig = {
  users: { label: "Utilisateurs", color: "var(--chart-2)" },
} satisfies ChartConfig

const pieColors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

export default function AdminDashboardPage() {
  const { t } = useTranslation()
  const { data, isLoading, error, mutate } = useSWR("admin-full-dashboard", async () => {
    const [users, courses, analytics, activeLearnersRes, totalXpRes] = await Promise.allSettled([
      adminUserApi.stats(),
      courseApi.getCourseStats(),
      analyticsApi.platformSummary(),
      request<{ activeLearners: number }>("course", "/api/admin/courses/active-learners", { mock: { activeLearners: 0 } }),
      request<{ totalXp: number }>("quiz", "/api/admin/quizzes/total-xp", { mock: { totalXp: 0 } }),
    ])

    const u = users.status === "fulfilled" ? users.value : { totalUsers: 0, newUsersThisMonth: 0, usersByRole: [], userGrowth: [] }
    const c = courses.status === "fulfilled" ? courses.value : { totalCourses: 0, pendingApprovals: 0, coursesByCategory: [] }
    const a = analytics.status === "fulfilled" ? analytics.value : { totalRevenue: 0, totalXp: 0, activeLearners: 0, monthlyRevenue: [] }
    const active = activeLearnersRes.status === "fulfilled" ? activeLearnersRes.value.activeLearners : a.activeLearners
    const xp = totalXpRes.status === "fulfilled" ? totalXpRes.value.totalXp : a.totalXp

    const summary: PlatformSummary = {
      totalUsers: u.totalUsers,
      totalCourses: c.totalCourses,
      totalRevenue: a.totalRevenue,
      totalXp: xp,
      pendingApprovals: c.pendingApprovals,
      activeLearners: active,
      newUsersThisMonth: u.newUsersThisMonth,
      usersByRole: u.usersByRole,
      monthlyRevenue: a.monthlyRevenue,
      userGrowth: u.userGrowth,
      coursesByCategory: c.coursesByCategory,
    }
    return summary
  }, { errorRetryCount: 2 })

  return (
    <DashboardGate isLoading={isLoading} error={error} data={data} onRetry={() => mutate()}>
      {(data) => <AdminDashboardContent data={data} />}
    </DashboardGate>
  )
}

function AdminDashboardContent({ data }: { data: PlatformSummary }) {
  const { t } = useTranslation()
  const { data: courseHeatmap } = useSWR("admin-course-heatmap", () => activityApi.adminHeatmap())
  const { data: quizHeatmap } = useSWR("admin-quiz-heatmap", () => activityApi.adminQuizHeatmap())

  return (
    <div className="space-y-6">
      <PageHeader title={t("adminDashboard.title")} description={t("adminDashboard.description")} />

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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard
          label={t("adminDashboard.users")}
          value={data.totalUsers.toLocaleString()}
          icon={Users}
          hint={t("adminDashboard.thisMonth", { count: data.newUsersThisMonth })}
          trend={{ value: `+${data.newUsersThisMonth}`, direction: "up" }}
        />
        <AdminStatCard label={t("adminDashboard.activeLearners")} value={data.activeLearners.toLocaleString()} icon={Activity} />
        <AdminStatCard label={t("adminDashboard.courses")} value={data.totalCourses} icon={BookOpen} />
        <AdminStatCard label={t("adminDashboard.pending")} value={data.pendingApprovals} icon={Clock} hint={t("adminDashboard.pendingCourses")} />
        <AdminStatCard label={t("adminDashboard.revenue")} value={`${data.totalRevenue.toLocaleString()}€`} icon={DollarSign} />
        <AdminStatCard label={t("adminDashboard.totalXp")} value={(data.totalXp ?? 0).toLocaleString()} icon={Zap} hint={t("adminDashboard.xpPoints")} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="size-4 text-primary" />
              {t("adminDashboard.userGrowth")}
            </CardTitle>
            <CardDescription>{t("adminDashboard.userGrowthDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={growthConfig} className="h-72 w-full">
              <AreaChart data={data.userGrowth} accessibilityLayer margin={{ left: 4, right: 12, top: 8 }}>
                <defs>
                  <linearGradient id="fillUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-users)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--color-users)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis tickLine={false} axisLine={false} width={32} tickMargin={4} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area dataKey="users" type="monotone" stroke="var(--color-users)" strokeWidth={2} fill="url(#fillUsers)" />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("adminDashboard.usersByRole")}</CardTitle>
            <CardDescription>{t("adminDashboard.usersByRoleDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={roleConfig} className="mx-auto aspect-square h-56">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent />} />
                <Pie data={data.usersByRole} dataKey="count" nameKey="role" innerRadius={52} strokeWidth={4}>
                  {data.usersByRole.map((entry, i) => (
                    <Cell key={entry.role} fill={pieColors[i % pieColors.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="mt-4 space-y-2">
              {data.usersByRole.map((entry, i) => (
                <div key={entry.role} className="flex items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: pieColors[i % pieColors.length] }} />
                    <span className="text-muted-foreground">{entry.role}</span>
                  </div>
                  <span className="font-semibold tabular-nums">{entry.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
