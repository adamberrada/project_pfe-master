"use client"

import { useState } from "react"
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileQuestion,
  Lightbulb,
  ListChecks,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"
import { aiApi, quizApi, type Quiz, type QuizResult } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

export function QuizRunner({ quiz, open, onOpenChange, onPassed }: { quiz: Quiz; open: boolean; onOpenChange: (v: boolean) => void; onPassed?: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [result, setResult] = useState<QuizResult | null>(null)
  const [remediation, setRemediation] = useState<string[] | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [explanations, setExplanations] = useState<Record<string, string>>({})
  const [explainingQuestions, setExplainingQuestions] = useState<Set<string>>(new Set())

  const questions = quiz.questions
  const total = questions.length
  const answeredCount = Object.keys(answers).length
  const progress = total > 0 ? (answeredCount / total) * 100 : 0
  const isLast = currentQuestion === total - 1

  async function submit() {
    setSubmitting(true)
    try {
      const res = await quizApi.submitQuiz(quiz.id, answers, quiz)
      setResult(res)
      if (res.passed) {
        onPassed?.()
      } else {
        const remList = await quizApi.getRemediation(quiz.id)
        if (remList.length > 0) {
          setRemediation(remList[0].recommendedLessons)
        }
      }
    } catch {
      toast.error("Échec de la soumission du quiz.")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleExplain(questionId: string, questionText: string, correctAnswer: string, userAnswer: string, options: string[]) {
    if (explanations[questionId]) return
    setExplainingQuestions((prev) => new Set(prev).add(questionId))
    try {
      const res = await aiApi.explain({ question: questionText, correctAnswer, userAnswer, options })
      setExplanations((prev) => ({ ...prev, [questionId]: res.explanation }))
    } catch {
      setExplanations((prev) => ({ ...prev, [questionId]: "Échec du chargement de l'explication." }))
    } finally {
      setExplainingQuestions((prev) => {
        const next = new Set(prev)
        next.delete(questionId)
        return next
      })
    }
  }

  function reset() {
    setAnswers({})
    setCurrentQuestion(0)
    setResult(null)
    setRemediation(null)
    setExplanations({})
    setExplainingQuestions(new Set())
  }

  function selectAnswer(questionId: string, optionId: string) {
    setAnswers((a) => ({ ...a, [questionId]: optionId }))
  }

  function goNext() {
    if (currentQuestion < total - 1) setCurrentQuestion((i) => i + 1)
  }

  function goPrev() {
    if (currentQuestion > 0) setCurrentQuestion((i) => i - 1)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset()
        onOpenChange(v)
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {result ? (
          /* ===== RESULTS VIEW ===== */
          <div className="flex flex-col gap-6 py-2">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg">
                <ListChecks className="size-5 text-primary" />
                {quiz.title} — Résultats
              </DialogTitle>
            </DialogHeader>

            {/* Score hero */}
            <div
              className={cn(
                "flex flex-col items-center gap-3 rounded-2xl border p-8 text-center shadow-sm",
                result.passed
                  ? "border-emerald-200 bg-gradient-to-b from-emerald-50/80 to-white"
                  : "border-red-200 bg-gradient-to-b from-red-50/80 to-white",
              )}
            >
              <div
                className={cn(
                  "flex size-16 items-center justify-center rounded-full",
                  result.passed ? "bg-emerald-100" : "bg-red-100",
                )}
              >
                {result.passed ? (
                  <Trophy className="size-8 text-emerald-600" />
                ) : (
                  <XCircle className="size-8 text-red-500" />
                )}
              </div>
              <p className="text-4xl font-bold tracking-tight">
                {result.scoreObtained}
                <span className="text-lg font-normal text-muted-foreground">/{result.maxScore}</span>
              </p>
              <div className="flex items-center gap-2">
                <Badge
                  variant={result.passed ? "default" : "destructive"}
                  className="px-4 py-1 text-sm"
                >
                  {result.passed ? "Réussi" : "Non réussi"}
                </Badge>
                <Badge variant="secondary" className="px-3 py-1">
                  {Math.round((result.scoreObtained / result.maxScore) * 100)}%
                </Badge>
              </div>
              {result.passed ? (
                <p className="text-sm text-emerald-700">Félicitations ! Vous avez réussi le quiz.</p>
              ) : (
                <p className="text-sm text-red-600">Quiz non réussi. Révisez et réessayez.</p>
              )}
            </div>

            {/* Answer review */}
            {result.answers && result.answers.length > 0 && (
              <div className="flex flex-col gap-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                  <FileQuestion className="size-4" /> Révision des réponses
                </p>
                {quiz.questions.map((q, idx) => {
                  const ans = result.answers?.find((a) => a.questionId === q.id)
                  const correct = ans?.correct ?? false
                  const isUnanswered = !ans
                  return (
                    <Card
                      key={q.id}
                      className={cn(
                        "overflow-hidden border shadow-sm",
                        isUnanswered ? "border-muted" : correct ? "border-emerald-200" : "border-red-200",
                      )}
                    >
                      <div
                        className={cn(
                          "flex items-center gap-3 border-b px-4 py-3",
                          isUnanswered
                            ? "border-muted bg-muted/20"
                            : correct ? "border-emerald-100 bg-emerald-50/50" : "border-red-100 bg-red-50/50",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-7 items-center justify-center rounded-full",
                            isUnanswered ? "bg-muted" : correct ? "bg-emerald-100" : "bg-red-100",
                          )}
                        >
                          {isUnanswered ? (
                            <span className="size-4 shrink-0" />
                          ) : correct ? (
                            <CheckCircle2 className="size-4 text-emerald-600" />
                          ) : (
                            <XCircle className="size-4 text-red-500" />
                          )}
                        </span>
                        <span className="text-sm font-medium">
                          Question {idx + 1}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "ml-auto text-xs",
                            isUnanswered
                              ? "border-muted-foreground/20 text-muted-foreground/50"
                              : correct
                                ? "border-emerald-200 text-emerald-700"
                                : "border-red-200 text-red-600",
                          )}
                        >
                          {ans?.pointsAwarded ?? 0} pt{(ans?.pointsAwarded ?? 0) > 1 ? "s" : ""}
                        </Badge>
                      </div>
                      <CardContent className="p-4">
                        <p className="text-sm font-medium leading-relaxed">{q.text}</p>
                        <div className="mt-3 flex flex-col gap-1.5">
                          {q.options.map((opt, oi) => {
                            const isSelected = ans?.selectedOptionId === opt.id
                            const optionCorrect = opt.correct ?? (typeof q.correctIndex === "number" ? oi === q.correctIndex : undefined)
                            const showCorrect = optionCorrect === true && !correct
                            let optionStyle = "border-border/50 bg-card"
                            if (isSelected && correct) optionStyle = "border-emerald-300 bg-emerald-50 text-emerald-800"
                            else if (isSelected) optionStyle = "border-red-300 bg-red-50 text-red-700"
                            else if (showCorrect) optionStyle = "border-emerald-300 bg-emerald-50 text-emerald-800"

                            return (
                              <div
                                key={opt.id}
                                className={cn(
                                  "flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm transition-colors",
                                  optionStyle,
                                )}
                              >
                                {isSelected && correct ? (
                                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                                ) : isSelected ? (
                                  <XCircle className="size-4 shrink-0 text-red-500" />
                                ) : showCorrect ? (
                                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                                ) : (
                                  <span className="size-4 shrink-0" />
                                )}
                                {opt.text}
                              </div>
                            )
                          })}
                        </div>
                        {!isUnanswered && (
                          <div className="mt-3">
                            {explanations[q.id] ? (
                              <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3 text-sm text-blue-800">
                                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                                  <Lightbulb className="size-3.5" /> Explication IA
                                </p>
                                <p className="leading-relaxed whitespace-pre-line">{explanations[q.id]}</p>
                              </div>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  const correctOption = q.options.find((o) => o.correct === true)
                                    ?? (typeof q.correctIndex === "number" ? q.options[q.correctIndex] : undefined)
                                  handleExplain(
                                    q.id,
                                    q.text,
                                    correctOption?.text ?? "",
                                    ans?.selectedOptionText ?? "",
                                    q.options.map((o) => o.text),
                                  )
                                }}
                                disabled={explainingQuestions.has(q.id)}
                                className="gap-1.5 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                              >
                                {explainingQuestions.has(q.id) ? (
                                  <Spinner className="size-3.5" />
                                ) : (
                                  <Sparkles className="size-3.5" />
                                )}
                                {correct ? "Expliquer la réponse" : "Expliquer l'erreur"}
                              </Button>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}

            {/* Remediation */}
            {remediation && (
              <Card className="border-amber-200 bg-amber-50/50">
                <CardContent className="flex flex-col gap-3 p-5">
                  <p className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                    <Lightbulb className="size-4 text-amber-600" /> Suggestions pour progresser
                  </p>
                  <ul className="flex flex-col gap-1.5 pl-2">
                    {remediation.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-amber-700">
                        <Sparkles className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 gap-2" onClick={reset}>
                <ListChecks className="size-4" /> Recommencer
              </Button>
              <Button className="flex-1 gap-2" onClick={() => onOpenChange(false)}>
                <CheckCircle2 className="size-4" /> Terminer
              </Button>
            </div>
          </div>
        ) : (
          /* ===== QUIZ VIEW ===== */
          <div className="flex flex-col gap-5 py-2">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg">
                <FileQuestion className="size-5 text-primary" />
                {quiz.title}
              </DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <FileQuestion className="size-3.5" />
                  {total} question{total > 1 ? "s" : ""}
                </span>
                <span className="flex items-center gap-1.5">
                  <ListChecks className="size-3.5" />
                  {quiz.totalPoints ?? total} point{(quiz.totalPoints ?? total) > 1 ? "s" : ""}
                </span>
                {quiz.durationMin && (
                  <span className="flex items-center gap-1.5">
                    <Clock className="size-3.5" />
                    {quiz.durationMin} min
                  </span>
                )}
                <Badge variant="secondary" className="ml-auto text-xs">
                  {answeredCount}/{total} répondue{(answeredCount > 1 || total > 1) ? "s" : ""}
                </Badge>
              </DialogDescription>
            </DialogHeader>

            {/* Progress bar */}
            <div className="flex items-center gap-3">
              <Progress value={progress} className="h-2 flex-1" />
              <span className="shrink-0 text-xs font-medium text-muted-foreground">
                {Math.round(progress)}%
              </span>
            </div>

            {/* Question navigation dots */}
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, i) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentQuestion(i)}
                  className={cn(
                    "size-7 rounded-md text-[11px] font-medium transition-colors",
                    i === currentQuestion
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : answers[q.id]
                        ? "bg-chart-3/20 text-chart-3"
                        : "bg-muted text-muted-foreground/60 hover:bg-muted/80",
                  )}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            {/* Current question */}
            <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
              <div className="mb-1 flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                  {currentQuestion + 1}
                </span>
                <span className="text-xs text-muted-foreground/60">
                  Question {currentQuestion + 1} sur {total}
                </span>
                <Badge variant="outline" className="ml-auto text-[10px]">
                  {questions[currentQuestion]?.points ?? 1} pt
                </Badge>
              </div>
              <p className="mt-2 text-base font-medium leading-relaxed">
                {questions[currentQuestion]?.text}
              </p>

              <RadioGroup
                value={answers[questions[currentQuestion]?.id] ?? ""}
                onValueChange={(v) => selectAnswer(questions[currentQuestion]?.id, v)}
                className="mt-4 flex flex-col gap-2"
              >
                {questions[currentQuestion]?.options.map((opt, oi) => (
                  <Label
                    key={opt.id}
                    htmlFor={opt.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-normal transition-all",
                      answers[questions[currentQuestion]?.id] === opt.id
                        ? "border-primary/50 bg-primary/5 shadow-sm"
                        : "border-border/50 hover:border-border hover:bg-secondary/40",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium transition-colors",
                        answers[questions[currentQuestion]?.id] === opt.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {String.fromCharCode(65 + oi)}
                    </span>
                    <RadioGroupItem value={opt.id} id={opt.id} className="sr-only" />
                    {opt.text}
                  </Label>
                ))}
              </RadioGroup>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={currentQuestion === 0}
                onClick={goPrev}
                className="gap-1.5"
              >
                <ChevronLeft className="size-4" /> Précédente
              </Button>

              <span className="text-xs text-muted-foreground">
                {answeredCount} répondue{answeredCount > 1 ? "s" : ""} sur {total}
              </span>

              {isLast ? (
                <Button
                  onClick={submit}
                  disabled={submitting || answeredCount < total}
                  size="sm"
                  className="gap-1.5 bg-gradient-to-r from-chart-3 to-emerald-500 text-white shadow-sm hover:from-chart-3/90 hover:to-emerald-500/90"
                >
                  {submitting ? (
                    <Spinner className="size-4" />
                  ) : (
                    <CheckCircle2 className="size-4" />
                  )}
                  Soumettre
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentQuestion === total - 1}
                  onClick={goNext}
                  className="gap-1.5"
                >
                  Suivante <ChevronRight className="size-4" />
                </Button>
              )}
            </div>

            {/* Quick submit when all answered */}
            {answeredCount === total && !isLast && (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-3">
                <CheckCircle2 className="size-4 text-emerald-600" />
                <span className="text-sm font-medium text-emerald-700">
                  Toutes les questions sont répondues.
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  className="ml-auto border-emerald-300 text-emerald-700 hover:bg-emerald-100"
                  onClick={() => setCurrentQuestion(total - 1)}
                >
                  Dernière question
                </Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
