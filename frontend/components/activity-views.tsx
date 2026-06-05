"use client"

import useSWR from "swr"
import { useState, useMemo } from "react"
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, Trophy } from "lucide-react"
import { activityApi, type HeatmapDay, type ScoreHistoryEntry } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { CartesianGrid, XAxis, YAxis, Line, LineChart, Bar, BarChart, Tooltip, ResponsiveContainer } from "recharts"

function formatShortDate(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
}

function getIntensityClass(count: number, maxCount: number): string {
  if (count === 0) return "bg-muted/30"
  const ratio = maxCount > 0 ? count / maxCount : 0
  if (ratio > 0.66) return "bg-chart-1"
  if (ratio > 0.33) return "bg-chart-3"
  return "bg-chart-2/60"
}

/* ========== ACTIVITY HEATMAP (MonkeyType-style CSS grid) ========== */
interface ActivityHeatmapProps {
  courseHeatmap: HeatmapDay[] | undefined
  quizHeatmap: HeatmapDay[] | undefined
  loading: boolean
}

export function ActivityHeatmap({ courseHeatmap, quizHeatmap, loading }: ActivityHeatmapProps) {
  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  const merged: Record<string, number> = {}
  if (courseHeatmap) courseHeatmap.forEach((d) => { merged[d.date] = (merged[d.date] ?? 0) + d.count })
  if (quizHeatmap) quizHeatmap.forEach((d) => { merged[d.date] = (merged[d.date] ?? 0) + d.count })

  const entries = Object.entries(merged).sort(([a], [b]) => a.localeCompare(b))
  if (entries.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <CalendarDays className="size-12 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">Aucune activité récente</p>
        </CardContent>
      </Card>
    )
  }

  const maxCount = Math.max(1, ...entries.map(([, count]) => count))

  const today = new Date()
  const startDate = new Date(today)
  startDate.setFullYear(startDate.getFullYear() - 1)
  startDate.setDate(startDate.getDate() + (7 - startDate.getDay()))

  const weeks: { weekStart: Date; days: { date: Date; count: number; iso: string }[] }[] = []
  let cursor = new Date(startDate)
  while (cursor <= today) {
    const weekStart = new Date(cursor)
    const days: { date: Date; count: number; iso: string }[] = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(cursor)
      const iso = d.toISOString().slice(0, 10)
      days.push({ date: d, count: merged[iso] ?? 0, iso })
      cursor.setDate(cursor.getDate() + 1)
      if (cursor > today) break
    }
    weeks.push({ weekStart, days })
  }

  const monthSpans: { label: string; span: number }[] = []
  let curLabel = ""
  let curSpan = 0
  let started = false
  weeks.forEach((w) => {
    const m = w.weekStart.toLocaleDateString("fr-FR", { month: "short" })
    if (m !== curLabel) {
      if (started) monthSpans.push({ label: curLabel, span: curSpan })
      curLabel = m
      curSpan = 1
      started = true
    } else {
      curSpan++
    }
  })
  if (started) monthSpans.push({ label: curLabel, span: curSpan })

  const dayLabels = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Activité (12 mois)</CardTitle>
        <CardDescription>Leçons complétées et quiz soumis par jour</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div className="inline-flex flex-col gap-1">
            <div className="grid gap-0.5 pl-10" style={{ gridTemplateColumns: `repeat(${weeks.length}, 12px)` }}>
              {monthSpans.map((m, i) => (
                <div key={i} className="text-[10px] text-muted-foreground truncate" style={{ gridColumn: `span ${m.span}` }}>
                  {m.label}
                </div>
              ))}
            </div>
            <div className="flex gap-0.5">
              <div className="flex flex-col gap-0.5 pr-1">
                {dayLabels.map((d) => (
                  <div key={d} className="h-3 text-[9px] leading-3 text-muted-foreground">{d}</div>
                ))}
              </div>
              {weeks.map((w, wi) => (
                <div key={wi} className="flex flex-col gap-0.5">
                  {w.days.map((d) => (
                    <div
                      key={d.iso}
                      title={`${d.iso}: ${d.count} activités`}
                      className={`h-3 w-3 rounded-sm ${getIntensityClass(d.count, maxCount)}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground">
            <span>Moins</span>
            <div className="h-2 w-2 rounded-sm bg-muted/30" />
            <div className="h-2 w-2 rounded-sm bg-chart-2/60" />
            <div className="h-2 w-2 rounded-sm bg-chart-3" />
            <div className="h-2 w-2 rounded-sm bg-chart-1" />
            <span>Plus</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

/* ========== PROGRESS LINE CHART (score history) ========== */
interface ScoreHistoryChartProps {
  data: ScoreHistoryEntry[] | undefined
  loading: boolean
}

export function ScoreHistoryChart({ data, loading }: ScoreHistoryChartProps) {
  const [period, setPeriod] = useState("all")

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  let filtered = data ?? []
  if (period === "last30") {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 30)
    filtered = filtered.filter((s) => new Date(s.submittedAt) >= cutoff)
  } else if (period === "last90") {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 90)
    filtered = filtered.filter((s) => new Date(s.submittedAt) >= cutoff)
  }

  if (filtered.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Progression aux quiz</CardTitle>
          <CardDescription>Évolution de vos scores dans le temps</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
          <Trophy className="size-12 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">Aucun quiz passé pour le moment</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base">Progression aux quiz</CardTitle>
          <CardDescription>Évolution de vos scores dans le temps</CardDescription>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tout</SelectItem>
            <SelectItem value="last90">3 mois</SelectItem>
            <SelectItem value="last30">30 jours</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{ score: { label: "Score %", color: "var(--chart-2)" } }}
          className="h-56 w-full"
        >
          <LineChart data={filtered}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="submittedAt"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10 }}
              tickFormatter={(v: string) => formatShortDate(v)}
              interval={Math.max(0, Math.floor(filtered.length / 6))}
            />
            <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
            <ChartTooltip
              content={<ChartTooltipContent />}
            />
            <Line
              type="monotone"
              dataKey="percentage"
              stroke="var(--color-score)"
              strokeWidth={2}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

/* ========== SCORE DISTRIBUTION BAR CHART ========== */
interface ScoreDistributionChartProps {
  data: ScoreHistoryEntry[] | undefined
  loading: boolean
}

export function ScoreDistributionChart({ data, loading }: ScoreDistributionChartProps) {
  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  const buckets = [
    { range: "0-20%", min: 0, max: 20, count: 0, color: "var(--chart-1)" },
    { range: "20-40%", min: 20, max: 40, count: 0, color: "var(--chart-2)" },
    { range: "40-60%", min: 40, max: 60, count: 0, color: "var(--chart-3)" },
    { range: "60-80%", min: 60, max: 80, count: 0, color: "var(--chart-4)" },
    { range: "80-100%", min: 80, max: 101, count: 0, color: "var(--chart-5)" },
  ]

  if (data) {
    for (const s of data) {
      const bucket = buckets.find((b) => s.percentage >= b.min && s.percentage < b.max)
      if (bucket) bucket.count++
    }
  }

  const total = data?.length ?? 0
  if (total === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Répartition des scores</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
          <Trophy className="size-12 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">Aucune donnée disponible</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Répartition des scores</CardTitle>
        <CardDescription>Distribution de vos résultats de quiz</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{ count: { label: "Nombre", color: "var(--chart-2)" } }}
          className="h-48 w-full"
        >
          <BarChart data={buckets}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="range" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="count" fill="var(--color-count)" radius={3} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

/* ========== WORK CALENDAR (month grid with activity dots) ========== */

const DAY_LABELS = ["L", "M", "M", "J", "V", "S", "D"]

interface WorkCalendarProps {
  courseHeatmap: HeatmapDay[] | undefined
  quizHeatmap: HeatmapDay[] | undefined
  loading: boolean
}

export function WorkCalendar({ courseHeatmap, quizHeatmap, loading }: WorkCalendarProps) {
  const [monthOffset, setMonthOffset] = useState(0)
  const today = new Date()
  const viewDate = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1)

  const merged = useMemo(() => {
    const m: Record<string, number> = {}
    if (courseHeatmap) courseHeatmap.forEach((d) => { m[d.date] = (m[d.date] ?? 0) + d.count })
    if (quizHeatmap) quizHeatmap.forEach((d) => { m[d.date] = (m[d.date] ?? 0) + d.count })
    return m
  }, [courseHeatmap, quizHeatmap])

  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate()
  const startDay = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay()
  const startOffset = startDay === 0 ? 6 : startDay - 1

  const cells: ({ day: number; iso: string; count: number; isToday: boolean } | null)[] = []
  for (let i = 0; i < startOffset; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${viewDate.getFullYear()}-${String(viewDate.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`
    const isToday = iso === today.toISOString().slice(0, 10) && monthOffset === 0
    cells.push({ day: d, iso, count: merged[iso] ?? 0, isToday })
  }

  const weeks: { cells: (typeof cells[number])[] }[] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push({ cells: cells.slice(i, i + 7) })

  const maxCount = Math.max(1, ...Object.values(merged))

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  const todayCount = merged[today.toISOString().slice(0, 10)] ?? 0

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Calendrier</CardTitle>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="size-7" onClick={() => setMonthOffset((p) => p - 1)}>
              <ChevronLeft className="size-4" />
            </Button>
            <span className="min-w-28 text-center text-sm font-medium">
              {viewDate.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
            </span>
            <Button variant="ghost" size="icon" className="size-7" onClick={() => setMonthOffset((p) => p + 1)} disabled={monthOffset >= 0}>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
        <CardDescription>
          {todayCount > 0
            ? `Aujourd'hui : ${todayCount} activité${todayCount > 1 ? "s" : ""}`
            : "Aucune activité aujourd'hui"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1">
          {DAY_LABELS.map((l, i) => (
            <div key={i} className="text-center text-[10px] font-medium text-muted-foreground">{l}</div>
          ))}
          {weeks.map((w, wi) =>
            w.cells.map((c, ci) =>
              c ? (
                <div
                  key={`${wi}-${ci}`}
                  title={`${c.iso}: ${c.count} activité${c.count > 1 ? "s" : ""}`}
                  className={`relative flex flex-col items-center justify-center rounded-md py-1 text-xs transition-colors ${
                    c.isToday ? "ring-1 ring-primary" : ""
                  } ${c.count > 0 ? "bg-primary/5" : ""}`}
                >
                  <span className={c.isToday ? "font-semibold text-primary" : "text-muted-foreground"}>
                    {c.day}
                  </span>
                  {c.count > 0 && (
                    <span
                      className="mt-0.5 size-1.5 rounded-full"
                      style={{
                        backgroundColor:
                          c.count / maxCount > 0.66
                            ? "var(--chart-1)"
                            : c.count / maxCount > 0.33
                              ? "var(--chart-3)"
                              : "var(--chart-2)",
                      }}
                    />
                  )}
                </div>
              ) : (
                <div key={`${wi}-${ci}`} />
              ),
            )
          )}
        </div>
      </CardContent>
    </Card>
  )
}
