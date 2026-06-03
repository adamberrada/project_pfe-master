"use client"

import useSWR from "swr"
import { toast } from "sonner"
import { Check, Trash2, ListChecks, Target, BarChart3, Layers } from "lucide-react"
import { quizApi, type Quiz } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { StatCard } from "@/components/stat-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Progress } from "@/components/ui/progress"

export default function AdminQuizzesPage() {
  const { data: stats, isLoading } = useSWR("admin-quiz-global", () => quizApi.getGlobalResults())

  async function validate(id: string) {
    await quizApi.validateQuiz(id)
    toast.success("Quiz validé")
  }

  async function remove(id: string) {
    await quizApi.deleteInappropriate(id)
    toast.success("Quiz supprimé")
  }

  if (isLoading || !stats) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Modération des quiz" description="Validez les quiz et consultez les résultats globaux." />

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Tentatives totales" value={stats.submissionCount.toLocaleString()} icon={ListChecks} />
        <StatCard label="Score moyen" value={`${Math.round(stats.averageScore)}%`} icon={Target} />
        <StatCard label="Taux de réussite" value={`${Math.round(stats.passRate)}%`} icon={BarChart3} />
        <StatCard label="Quiz créés" value={stats.quizCount} icon={Layers} />
      </div>
    </div>
  )
}
