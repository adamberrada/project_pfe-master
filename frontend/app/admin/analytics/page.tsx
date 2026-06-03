"use client"

import useSWR from "swr"
import { analyticsApi } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

const growthConfig = {
  users: { label: "Utilisateurs", color: "var(--chart-2)" },
} satisfies ChartConfig

const categoryConfig = {
  count: { label: "Cours", color: "var(--chart-3)" },
} satisfies ChartConfig

export default function AdminAnalyticsPage() {
  const { data, isLoading } = useSWR("admin-analytics", () => analyticsApi.platformSummary())

  if (isLoading || !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Statistiques de la plateforme" description="Évolution de la communauté et activité globale." />

      <Card>
        <CardHeader>
          <CardTitle>Croissance des utilisateurs</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={growthConfig} className="h-80 w-full">
            <AreaChart data={data.userGrowth} accessibilityLayer>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <defs>
                <linearGradient id="fillUsers" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-users)" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="var(--color-users)" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <Area dataKey="users" type="monotone" stroke="var(--color-users)" fill="url(#fillUsers)" strokeWidth={2} />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cours par catégorie</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={categoryConfig} className="h-72 w-full">
            <BarChart data={data.coursesByCategory} layout="vertical" accessibilityLayer>
              <CartesianGrid horizontal={false} />
              <XAxis type="number" hide />
              <YAxis dataKey="category" type="category" tickLine={false} axisLine={false} width={110} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={6} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  )
}
