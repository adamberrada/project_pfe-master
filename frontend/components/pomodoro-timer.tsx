"use client"

import { Coffee, Clock } from "lucide-react"
import { usePomodoro } from "./pomodoro-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export function PomodoroTimer() {
  const { phase, timeLeft, running, cycle, startWork, pause, resume, stop, completeEarly } = usePomodoro()

  if (phase === "idle") {
    return (
      <Card className="overflow-hidden border-primary/10">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <Clock className="size-4" />
            Pomodoro
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-3 pt-0">
          <p className="text-sm text-muted-foreground">25 minutes de travail ciblé</p>
          <Button size="sm" onClick={startWork} className="w-full gap-1.5">
            <Clock className="size-3.5" />
            Démarrer un focus
          </Button>
        </CardContent>
      </Card>
    )
  }

  const isBreak = phase === "short_break" || phase === "long_break"
  const total = isBreak
    ? (phase === "long_break" ? 15 : 5) * 60
    : 25 * 60
  const progress = ((total - timeLeft) / total) * 100
  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  const display = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`

  const label = isBreak ? "Pause" : "Focus"
  const Icon = isBreak ? Coffee : Clock

  return (
    <Card className="overflow-hidden border-primary/10">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Icon className="size-4" />
          {label}
          {!isBreak && <span className="ml-auto text-xs text-muted-foreground">Cycle {cycle + 1}/4</span>}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-3 pt-0">
        <div className="relative flex items-center justify-center">
          <svg className="size-28 -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="44" fill="none" stroke="hsl(var(--muted))" strokeWidth="6" />
            <circle
              cx="50" cy="50" r="44" fill="none"
              className={cn("transition-all duration-500", isBreak ? "stroke-green-400" : "stroke-primary")}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 44}`}
              strokeDashoffset={`${2 * Math.PI * 44 * (1 - progress / 100)}`}
            />
          </svg>
          <span className={cn("absolute text-2xl font-bold tabular-nums", isBreak ? "text-green-500" : "text-primary")}>
            {display}
          </span>
        </div>

        <div className="flex w-full gap-2">
          {!running ? (
            <Button size="sm" onClick={resume} disabled={timeLeft === 0} className="flex-1 gap-1.5">
              <Clock className="size-3.5" />
              Reprendre
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={pause} className="flex-1 gap-1.5">
              <Coffee className="size-3.5" />
              Pause
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={stop} className="gap-1.5">
            Arrêter
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
