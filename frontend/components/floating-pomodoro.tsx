"use client"

import { usePomodoro } from "./pomodoro-context"
import { Button } from "./ui/button"
import { Play, Pause, Square, Timer, Coffee, Gamepad2 } from "lucide-react"
import { cn } from "@/lib/utils"

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
}

export function FloatingPomodoro() {
  const { phase, timeLeft, running, startWork, pause, resume, stop, openGameDialog } = usePomodoro()

  if (phase === "idle") {
    return (
      <div className="flex items-center gap-1">
        <button
          onClick={startWork}
          className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
        >
          <Timer className="size-3.5" />
          Pomodoro 25:00
        </button>
        <button
          onClick={openGameDialog}
          className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1.5 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-200 dark:bg-amber-900/30 dark:text-amber-400"
          title="Jeux"
        >
          <Gamepad2 className="size-3.5" />
          Jeux
        </button>
      </div>
    )
  }

  const isBreak = phase === "short_break" || phase === "long_break"
  const label = isBreak ? "Pause" : "Focus"
  const Icon = isBreak ? Coffee : Timer

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
        isBreak ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-primary/10 text-primary",
      )}
    >
      <Icon className="size-3.5" />
      <span className="tabular-nums">{formatTime(timeLeft)}</span>
      <span className="hidden sm:inline">{label}</span>
      <span className="mx-0.5 text-muted-foreground/40">|</span>
      {running ? (
        <Button variant="ghost" size="icon" className="size-5" onClick={pause} aria-label="Pause">
          <Pause className="size-3" />
        </Button>
      ) : (
        <Button variant="ghost" size="icon" className="size-5" onClick={resume} aria-label="Reprendre">
          <Play className="size-3" />
        </Button>
      )}
      <Button variant="ghost" size="icon" className="size-5 text-muted-foreground hover:text-destructive" onClick={stop} aria-label="Arrêter">
        <Square className="size-3" />
      </Button>
    </div>
  )
}
