"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { useAuth } from "@/components/auth-provider"
import { Award, CheckCircle2, Search, TrendingUp, Users, XCircle } from "lucide-react"
import { analyticsApi, courseApi, type CourseStudent } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { StatCard } from "@/components/stat-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
}

function scoreTone(score: number) {
  if (score >= 75) return "text-chart-2"
  if (score >= 50) return "text-chart-4"
  return "text-destructive"
}

export default function TeacherStudentsPage() {
  const { user } = useAuth()
  const { data: coursesData } = useSWR(["teacher-courses", user?.id, 0], () => courseApi.listTeacherCourses(0))
  const courses = coursesData?.content ?? []
  const [courseId, setCourseId] = useState<string>("")
  const selected = courseId || courses?.[0]?.id || ""

  const { data: students, isLoading } = useSWR(selected ? ["course-students", selected] : null, () =>
    analyticsApi.teacherCourseStudents(selected),
  )

  const [query, setQuery] = useState("")
  const [detail, setDetail] = useState<CourseStudent | null>(null)

  const filtered = useMemo(() => {
    const list = Array.isArray(students) ? students : []
    const q = query.trim().toLowerCase()
    if (!q) return list
    return list.filter((s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q))
  }, [students, query])

  const summary = useMemo(() => {
    const list = Array.isArray(students) ? students : []
    if (list.length === 0) return { count: 0, avgProgress: 0, avgScore: 0, active: 0 }
    const avgProgress = Math.round(list.reduce((a, s) => a + s.progress, 0) / list.length)
    const scored = list.filter((s) => s.quizzesTaken > 0)
    const avgScore = scored.length ? Math.round(scored.reduce((a, s) => a + s.avgScore, 0) / scored.length) : 0
    const active = list.filter((s) => s.progress > 0).length
    return { count: list.length, avgProgress, avgScore, active }
  }, [students])

  return (
    <div>
      <PageHeader
        title="Suivi des apprenants"
        description="Listez vos apprenants, suivez leur progression et consultez leurs scores aux quiz."
        action={
          <Select value={selected} onValueChange={setCourseId}>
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

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Apprenants" value={summary.count} icon={Users} />
        <StatCard label="Apprenants actifs" value={summary.active} icon={TrendingUp} />
        <StatCard label="Progression moyenne" value={`${summary.avgProgress}%`} icon={CheckCircle2} />
        <StatCard label="Score moyen" value={`${summary.avgScore}%`} icon={Award} />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Liste des apprenants</CardTitle>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-8"
              placeholder="Rechercher un apprenant…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Rechercher un apprenant"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12"><Spinner className="size-5 text-primary" /></div>
          ) : filtered.length === 0 ? (
            <Empty className="py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Users className="size-5" />
                </EmptyMedia>
                <EmptyTitle>Aucun apprenant</EmptyTitle>
                <EmptyDescription>
                  {query ? "Aucun apprenant ne correspond à votre recherche." : "Aucun apprenant inscrit à ce cours pour le moment."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Apprenant</TableHead>
                  <TableHead>Progression</TableHead>
                  <TableHead className="text-center">Score moyen</TableHead>
                  <TableHead className="text-center">Quiz passés</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Dernière activité</TableHead>
                  <TableHead className="text-right">Scores</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarFallback className="bg-secondary text-xs">{initials(s.name)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{s.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{s.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={s.progress} className="w-24" />
                        <span className="text-xs text-muted-foreground">{s.progress}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      {s.quizzesTaken > 0 ? (
                        <span className={`text-sm font-semibold ${scoreTone(s.avgScore)}`}>{s.avgScore}%</span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center text-sm text-muted-foreground">{s.quizzesTaken}</TableCell>
                    <TableCell className="hidden text-right text-sm text-muted-foreground sm:table-cell">{s.lastActive}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => setDetail(s)} disabled={s.quizzesTaken === 0}>
                        Voir scores
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Scores de {detail?.name}</DialogTitle>
            <DialogDescription>Détail des résultats aux quiz du cours.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            {(detail?.scores ?? []).map((sc) => {
              const pct = sc.total ? Math.round((sc.score / sc.total) * 100) : 0
              return (
                <div key={sc.quizId} className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{sc.quizTitle}</p>
                    {sc.submittedAt && <p className="text-xs text-muted-foreground">Soumis le {sc.submittedAt}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className={`text-sm font-semibold ${scoreTone(pct)}`}>
                      {sc.score}/{sc.total}
                    </span>
                    <Badge variant={sc.passed ? "default" : "outline"} className="gap-1">
                      {sc.passed ? <CheckCircle2 className="size-3" /> : <XCircle className="size-3" />}
                      {sc.passed ? "Réussi" : "Échoué"}
                    </Badge>
                  </div>
                </div>
              )
            })}
            {detail && detail.scores.length === 0 && (
              <p className="py-4 text-center text-sm text-muted-foreground">Aucun quiz passé.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
