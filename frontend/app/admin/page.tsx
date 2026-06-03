"use client"

import useSWR from "swr"
import { Users, BookOpen, Clock, UserPlus, Activity, Zap, DollarSign } from "lucide-react"
import { adminUserApi, analyticsApi, courseApi, type PlatformSummary } from "@/lib/api"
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

const roleConfig = {
  count: { label: "Utilisateurs" },
} satisfies ChartConfig

const growthConfig = {
  users: { label: "Utilisateurs", color: "var(--chart-2)" },
} satisfies ChartConfig

const pieColors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

export default function AdminDashboardPage() {
  const { data, isLoading, error, mutate } = useSWR("admin-full-dashboard", async () => {
    const [users, courses, analytics] = await Promise.all([
      adminUserApi.stats(),
      courseApi.getCourseStats(),
      analyticsApi.platformSummary(),
    ])
    const summary: PlatformSummary = {
      totalUsers: users.totalUsers,
      totalCourses: courses.totalCourses,
      totalRevenue: analytics.totalRevenue,
      totalXp: analytics.totalXp,
      pendingApprovals: courses.pendingApprovals,
      activeLearners: analytics.activeLearners,
      newUsersThisMonth: users.newUsersThisMonth,
      usersByRole: users.usersByRole,
      monthlyRevenue: analytics.monthlyRevenue,
      userGrowth: users.userGrowth,
      coursesByCategory: courses.coursesByCategory,
    }
    return summary
  })

  return (
    <DashboardGate isLoading={isLoading} error={error} data={data} onRetry={() => mutate()}>
      {(data) => <AdminDashboardContent data={data} />}
    </DashboardGate>
  )
}

function AdminDashboardContent({ data }: { data: PlatformSummary }) {
  return (
    <div className="space-y-6">
      <PageHeader title="Tableau de bord administrateur" description="Vue d'ensemble de la plateforme." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard
          label="Utilisateurs"
          value={data.totalUsers.toLocaleString()}
          icon={Users}
          hint={`+${data.newUsersThisMonth} ce mois-ci`}
          trend={{ value: `+${data.newUsersThisMonth}`, direction: "up" }}
        />
        <AdminStatCard label="Apprenants actifs" value={data.activeLearners.toLocaleString()} icon={Activity} />
        <AdminStatCard label="Cours" value={data.totalCourses} icon={BookOpen} />
        <AdminStatCard label="En attente" value={data.pendingApprovals} icon={Clock} hint="Cours a valider" />
        <AdminStatCard label="Revenus" value={`${data.totalRevenue.toLocaleString()}€`} icon={DollarSign} />
        <AdminStatCard label="XP Total" value={(data.totalXp ?? 0).toLocaleString()} icon={Zap} hint="Points d'expérience" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="size-4 text-primary" />
              Croissance des utilisateurs
            </CardTitle>
            <CardDescription>Nombre d&apos;inscriptions par mois.</CardDescription>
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
            <CardTitle>Utilisateurs par rôle</CardTitle>
            <CardDescription>Répartition des comptes.</CardDescription>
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
