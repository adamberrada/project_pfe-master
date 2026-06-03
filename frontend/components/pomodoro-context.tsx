"use client"

import { createContext, useContext, useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { pomodoroApi } from "@/lib/api"
import { useAuth } from "./auth-provider"

type Phase = "idle" | "work" | "short_break" | "long_break"

interface PomodoroState {
  phase: Phase
  timeLeft: number
  running: boolean
  cycle: number
  sessionId: string | null
}

interface PomodoroContextType extends PomodoroState {
  startWork: () => void
  pause: () => void
  resume: () => void
  stop: () => void
  completeEarly: () => void
  openGameDialog: () => void
}

const WORK_MINUTES = 25
const SHORT_BREAK_MINUTES = 5
const LONG_BREAK_MINUTES = 15
const CYCLES_BEFORE_LONG_BREAK = 4

const PomodoroContext = createContext<PomodoroContextType | null>(null)

export function PomodoroProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [phase, setPhase] = useState<Phase>("idle")
  const [timeLeft, setTimeLeft] = useState(WORK_MINUTES * 60)
  const [running, setRunning] = useState(false)
  const [cycle, setCycle] = useState(0)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [openGame, setOpenGame] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  useEffect(() => {
    return clearTimer
  }, [clearTimer])

  useEffect(() => {
    if (!running) return
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearTimer()
          setRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }, [running, clearTimer])

  const advancePhase = useCallback(() => {
    if (phase === "work") {
      const nextCycle = cycle + 1
      setCycle(nextCycle)
      const isLongBreak = nextCycle >= CYCLES_BEFORE_LONG_BREAK
      const nextPhase = isLongBreak ? "long_break" : "short_break"
      const duration = isLongBreak ? LONG_BREAK_MINUTES : SHORT_BREAK_MINUTES
      setPhase(nextPhase)
      setTimeLeft(duration * 60)
      setSessionId(null)
      if (nextPhase === "long_break") setCycle(0)
      setOpenGame(true)
    } else {
      setPhase("work")
      setTimeLeft(WORK_MINUTES * 60)
      setOpenGame(false)
    }
  }, [phase, cycle])

  useEffect(() => {
    if (!running && timeLeft === 0 && phase !== "idle") {
      advancePhase()
    }
  }, [running, timeLeft, phase, advancePhase])

  const startWork = useCallback(async () => {
    setPhase("work")
    setTimeLeft(WORK_MINUTES * 60)
    setRunning(true)
    setCycle(0)
    setOpenGame(false)
    try {
      const session = await pomodoroApi.start({
        workDurationMinutes: WORK_MINUTES,
        breakDurationMinutes: LONG_BREAK_MINUTES,
      })
      setSessionId(session.id)
    } catch {}
  }, [])

  const pause = useCallback(() => {
    setRunning(false)
  }, [])

  const resume = useCallback(() => {
    if (timeLeft > 0) setRunning(true)
  }, [timeLeft])

  const stop = useCallback(() => {
    clearTimer()
    setPhase("idle")
    setTimeLeft(WORK_MINUTES * 60)
    setRunning(false)
    setCycle(0)
    setSessionId(null)
    setOpenGame(false)
  }, [clearTimer])

  const completeEarly = useCallback(async () => {
    clearTimer()
    setRunning(false)
    setTimeLeft(0)
    if (sessionId) {
      try { await pomodoroApi.complete(sessionId) } catch {}
    }
  }, [clearTimer, sessionId])

  const openGameDialog = useCallback(() => {
    setOpenGame(true)
  }, [])

  return (
    <PomodoroContext.Provider
      value={{
        phase, timeLeft, running, cycle, sessionId,
        startWork, pause, resume, stop, completeEarly, openGameDialog,
      }}
    >
      {children}
      <BreakGameDialog open={openGame} onClose={() => setOpenGame(false)} />
    </PomodoroContext.Provider>
  )
}

export function usePomodoro() {
  const ctx = useContext(PomodoroContext)
  if (!ctx) throw new Error("usePomodoro must be used within PomodoroProvider")
  return ctx
}

function BreakGameDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [game, setGame] = useState<"memory" | "tictactoe" | "2048">("memory")

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-background shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-bold">Pause jeux</h2>
          <button onClick={onClose} className="text-sm text-muted-foreground hover:text-foreground">
            Continuer plus tard
          </button>
        </div>
        <div className="flex gap-2 border-b px-6 py-2">
          {(["memory", "tictactoe", "2048"] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGame(g)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                game === g ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              {g === "memory" ? "Memory" : g === "tictactoe" ? "Tic-Tac-Toe" : "2048"}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-auto p-6">
          {game === "memory" && <MemoryGame />}
          {game === "tictactoe" && <TicTacToe />}
          {game === "2048" && <Game2048 />}
        </div>
      </div>
    </div>
  )
}

function MemoryGame() {
  const emojis = ["🐶", "🐱", "🐸", "🦊", "🐻", "🐼", "🐨", "🦁"]
  const [cards, setCards] = useState<{ id: number; emoji: string; flipped: boolean; matched: boolean }[]>(() =>
    [...emojis, ...emojis]
      .sort(() => Math.random() - 0.5)
      .map((emoji, i) => ({ id: i, emoji, flipped: false, matched: false }))
  )
  const [flipped, setFlipped] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [locked, setLocked] = useState(false)

  const handleClick = (id: number) => {
    if (locked || cards[id].flipped || cards[id].matched) return
    const newCards = [...cards]
    newCards[id].flipped = true
    setCards(newCards)
    const newFlipped = [...flipped, id]
    setFlipped(newFlipped)
    if (newFlipped.length === 2) {
      setLocked(true)
      setMoves((m) => m + 1)
      const [a, b] = newFlipped
      if (cards[a].emoji === cards[b].emoji) {
        setTimeout(() => {
          setCards((prev) => prev.map((c) => (c.id === a || c.id === b ? { ...c, matched: true } : c)))
          setFlipped([])
          setLocked(false)
        }, 400)
      } else {
        setTimeout(() => {
          setCards((prev) => prev.map((c) => (newFlipped.includes(c.id) ? { ...c, flipped: false } : c)))
          setFlipped([])
          setLocked(false)
        }, 800)
      }
    }
  }

  const reset = () => {
    setCards(
      [...emojis, ...emojis]
        .sort(() => Math.random() - 0.5)
        .map((emoji, i) => ({ id: i, emoji, flipped: false, matched: false }))
    )
    setFlipped([])
    setMoves(0)
  }

  const won = cards.length > 0 && cards.every((c) => c.matched)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Coups: {moves}</p>
        <button onClick={reset} className="rounded-lg bg-muted px-3 py-1 text-xs font-medium hover:bg-muted/70">
          Nouvelle partie
        </button>
      </div>
      {won && <p className="text-center text-sm font-medium text-green-600">Bravo ! Vous avez gagné en {moves} coups !</p>}
      <div className="grid grid-cols-4 gap-2">
        {cards.map((card) => (
          <button
            key={card.id}
            onClick={() => handleClick(card.id)}
            className={`flex aspect-square items-center justify-center rounded-xl text-2xl transition-all ${
              card.matched
                ? "bg-green-100 opacity-60 dark:bg-green-900"
                : card.flipped
                  ? "bg-card shadow"
                  : "bg-primary/10 hover:bg-primary/20"
            }`}
          >
            {card.flipped || card.matched ? card.emoji : "?"}
          </button>
        ))}
      </div>
    </div>
  )
}

function TicTacToe() {
  const [board, setBoard] = useState<string[]>(Array(9).fill(null))
  const [player, setPlayer] = useState<"X" | "O">("X")
  const [winner, setWinner] = useState<string | null>(null)
  const [draw, setDraw] = useState(false)

  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ]

  const checkWinner = (b: string[]) => {
    for (const [a, b_, c] of lines) {
      if (b[a] && b[a] === b[b_] && b[a] === b[c]) return b[a]
    }
    return null
  }

  const minimax = (b: string[], depth: number, isMax: boolean): number => {
    const w = checkWinner(b)
    if (w === "O") return 10 - depth
    if (w === "X") return depth - 10
    if (b.every((s) => s)) return 0
    if (isMax) {
      let best = -Infinity
      for (let i = 0; i < 9; i++) {
        if (!b[i]) { b[i] = "O"; best = Math.max(best, minimax(b, depth + 1, false)); b[i] = null }
      }
      return best
    } else {
      let best = Infinity
      for (let i = 0; i < 9; i++) {
        if (!b[i]) { b[i] = "X"; best = Math.min(best, minimax(b, depth + 1, true)); b[i] = null }
      }
      return best
    }
  }

  const aiMove = (b: string[]) => {
    let bestScore = -Infinity
    let bestMove = -1
    for (let i = 0; i < 9; i++) {
      if (!b[i]) {
        b[i] = "O"
        const score = minimax(b, 0, false)
        b[i] = null
        if (score > bestScore) { bestScore = score; bestMove = i }
      }
    }
    return bestMove
  }

  const handleClick = (i: number) => {
    if (board[i] || winner || draw || player !== "X") return
    const newBoard = [...board]
    newBoard[i] = "X"
    setBoard(newBoard)
    const w = checkWinner(newBoard)
    if (w) { setWinner(w); return }
    if (newBoard.every((s) => s)) { setDraw(true); return }
    setPlayer("O")
    setTimeout(() => {
      const ai = aiMove(newBoard)
      if (ai >= 0) {
        newBoard[ai] = "O"
        setBoard([...newBoard])
        const w2 = checkWinner(newBoard)
        if (w2) setWinner(w2)
        else if (newBoard.every((s) => s)) setDraw(true)
        setPlayer("X")
      }
    }, 300)
  }

  const reset = () => {
    setBoard(Array(9).fill(null))
    setPlayer("X")
    setWinner(null)
    setDraw(false)
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {winner && <p className="text-sm font-medium text-green-600">{winner === "O" ? "L'IA" : "Vous"} a gagné !</p>}
      {draw && <p className="text-sm font-medium text-amber-600">Match nul !</p>}
      {!winner && !draw && <p className="text-sm text-muted-foreground">{player === "X" ? "À vous de jouer" : "L'IA réfléchit..."}</p>}
      <div className="grid grid-cols-3 gap-2">
        {board.map((cell, i) => (
          <button
            key={i}
            onClick={() => handleClick(i)}
            className="flex size-20 items-center justify-center rounded-xl bg-muted text-3xl font-bold hover:bg-muted/70"
          >
            {cell}
          </button>
        ))}
      </div>
      <button onClick={reset} className="rounded-lg bg-muted px-4 py-2 text-sm font-medium hover:bg-muted/70">
        Nouvelle partie
      </button>
    </div>
  )
}

function Game2048() {
  const createEmpty = () => Array.from({ length: 4 }, () => Array(4).fill(0))

  const addTile = (grid: number[][]) => {
    const empty = []
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++)
        if (!grid[r][c]) empty.push([r, c])
    if (!empty.length) return grid
    const [r, c] = empty[Math.floor(Math.random() * empty.length)]
    grid[r][c] = Math.random() < 0.9 ? 2 : 4
    return grid
  }

  const initGrid = () => addTile(addTile(createEmpty()))

  const [grid, setGrid] = useState<number[][]>(initGrid)
  const [score, setScore] = useState(0)
  const [gameOver, setGameOver] = useState(false)

  const slide = (row: number[]) => {
    const filtered = row.filter((v) => v)
    const newRow: number[] = []
    let s = 0
    for (let i = 0; i < filtered.length; i++) {
      if (filtered[i] === filtered[i + 1]) {
        newRow.push(filtered[i] * 2)
        s += filtered[i] * 2
        i++
      } else {
        newRow.push(filtered[i])
      }
    }
    while (newRow.length < 4) newRow.push(0)
    return { row: newRow, score: s }
  }

  const move = (dir: "left" | "right" | "up" | "down") => {
    if (gameOver) return
    let newGrid = grid.map((r) => [...r])
    let addedScore = 0

    if (dir === "left") {
      for (let r = 0; r < 4; r++) {
        const { row, score: s } = slide(newGrid[r])
        newGrid[r] = row; addedScore += s
      }
    } else if (dir === "right") {
      for (let r = 0; r < 4; r++) {
        const { row, score: s } = slide(newGrid[r].reverse())
        newGrid[r] = row.reverse(); addedScore += s
      }
    } else if (dir === "up") {
      for (let c = 0; c < 4; c++) {
        const col = [newGrid[0][c], newGrid[1][c], newGrid[2][c], newGrid[3][c]]
        const { row, score: s } = slide(col)
        for (let r = 0; r < 4; r++) newGrid[r][c] = row[r]
        addedScore += s
      }
    } else if (dir === "down") {
      for (let c = 0; c < 4; c++) {
        const col = [newGrid[3][c], newGrid[2][c], newGrid[1][c], newGrid[0][c]]
        const { row, score: s } = slide(col)
        for (let r = 0; r < 4; r++) newGrid[3 - r][c] = row[r]
        addedScore += s
      }
    }

    const changed = JSON.stringify(newGrid) !== JSON.stringify(grid)
    if (!changed) return

    newGrid = addTile(newGrid)
    setGrid(newGrid)
    setScore((s) => s + addedScore)

    const hasMove = newGrid.some((r, ri) =>
      r.some((v, ci) =>
        !v || (ci < 3 && r[ci + 1] === v) || (ri < 3 && newGrid[ri + 1][ci] === v)
      )
    )
    if (!hasMove) setGameOver(true)
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key.startsWith("Arrow")) { e.preventDefault(); move({ ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[e.key] as "left" | "right" | "up" | "down") }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  })

  const reset = () => { setGrid(initGrid()); setScore(0); setGameOver(false) }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full items-center justify-between">
        <p className="text-sm font-bold">Score: {score}</p>
        <button onClick={reset} className="rounded-lg bg-muted px-3 py-1 text-xs font-medium hover:bg-muted/70">
          Nouveau
        </button>
      </div>
      {gameOver && <p className="text-sm font-medium text-red-500">Game Over !</p>}
      <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-muted p-1.5">
        {grid.flat().map((v, i) => (
          <div
            key={i}
            className={`flex size-14 items-center justify-center rounded-lg text-lg font-bold transition-colors ${
              v ? `bg-primary/10 text-foreground` : "bg-muted/50"
            }`}
            style={{ fontSize: v >= 100 ? v >= 1000 ? "14px" : "16px" : "20px" }}
          >
            {v || ""}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        {(["left", "up", "down", "right"] as const).map((d) => (
          <button
            key={d}
            onClick={() => move(d)}
            className="rounded-lg bg-muted px-4 py-2 text-xs font-medium capitalize hover:bg-muted/70"
          >
            {d === "up" ? "↑" : d === "down" ? "↓" : d === "left" ? "←" : "→"}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Utilisez les touches fléchées ou les boutons</p>
    </div>
  )
}
