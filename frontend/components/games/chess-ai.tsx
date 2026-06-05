"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { useTranslation } from "react-i18next"
import { Chess, type Square, type Move } from "chess.js"

/* ---------- Unicode ---------- */
const PIECES: Record<string, string> = {
  wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙",
  bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟",
}
const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"]
const sq = (r: number, c: number) => (FILES[c] + (8 - r)) as Square

/* ---------- Piece-Square Tables ---------- */
const PST: Record<string, number[]> = {
  p: [
    0,  0,  0,  0,  0,  0,  0,  0,
   50, 50, 50, 50, 50, 50, 50, 50,
   10, 10, 20, 30, 30, 20, 10, 10,
    5,  5, 10, 25, 25, 10,  5,  5,
    0,  0,  0, 20, 20,  0,  0,  0,
    5, -5,-10,  0,  0,-10, -5,  5,
    5, 10, 10,-20,-20, 10, 10,  5,
    0,  0,  0,  0,  0,  0,  0,  0,
  ],
  n: [
  -50,-40,-30,-30,-30,-30,-40,-50,
  -40,-20,  0,  0,  0,  0,-20,-40,
  -30,  0, 10, 15, 15, 10,  0,-30,
  -30,  5, 15, 20, 20, 15,  5,-30,
  -30,  0, 15, 20, 20, 15,  0,-30,
  -30,  5, 10, 15, 15, 10,  5,-30,
  -40,-20,  0,  5,  5,  0,-20,-40,
  -50,-40,-30,-30,-30,-30,-40,-50,
  ],
  b: [
  -20,-10,-10,-10,-10,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  5, 10, 10,  5,  0,-10,
  -10,  5,  5, 10, 10,  5,  5,-10,
  -10,  0, 10, 10, 10, 10,  0,-10,
  -10, 10, 10, 10, 10, 10, 10,-10,
  -10,  5,  0,  0,  0,  0,  5,-10,
  -20,-10,-10,-10,-10,-10,-10,-20,
  ],
  r: [
    0,  0,  0,  0,  0,  0,  0,  0,
    5, 10, 10, 10, 10, 10, 10,  5,
   -5,  0,  0,  0,  0,  0,  0, -5,
   -5,  0,  0,  0,  0,  0,  0, -5,
   -5,  0,  0,  0,  0,  0,  0, -5,
   -5,  0,  0,  0,  0,  0,  0, -5,
   -5,  0,  0,  0,  0,  0,  0, -5,
    0,  0,  0,  5,  5,  0,  0,  0,
  ],
  q: [
  -20,-10,-10, -5, -5,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  5,  5,  5,  5,  0,-10,
   -5,  0,  5,  5,  5,  5,  0, -5,
    0,  0,  5,  5,  5,  5,  0, -5,
  -10,  5,  5,  5,  5,  5,  0,-10,
  -10,  0,  5,  0,  0,  0,  0,-10,
  -20,-10,-10, -5, -5,-10,-10,-20,
  ],
  k: [
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -20,-30,-30,-40,-40,-30,-30,-20,
  -10,-20,-20,-20,-20,-20,-20,-10,
   20, 20,  0,  0,  0,  0, 20, 20,
   20, 30, 10,  0,  0, 10, 30, 20,
  ],
}

const PV: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 }

/* ---------- Evaluation ---------- */
function evaluate(g: Chess): number {
  const board = g.board()
  let score = 0
  const bishops: Record<string, number> = { w: 0, b: 0 }

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c]
      if (!p) continue
      const idx = p.color === "w" ? r * 8 + c : (7 - r) * 8 + c
      const pst = PST[p.type]?.[idx] ?? 0
      score += (p.color === "w" ? 1 : -1) * (PV[p.type] + pst)
      if (p.type === "b") bishops[p.color]++
    }
  }

  if (bishops.w >= 2) score += 30
  if (bishops.b >= 2) score -= 30

  /* King safety: penalize pawn moves in front of king */
  const kingFiles = [4, 5, 6, 7] /* e, f, g, h for white kingside castling; mirrored for black */
  for (let f = 3; f <= 6; f++) {
    const wPawn = board[6]?.[f]?.type === "p" && board[6][f]?.color === "w"
    const bPawn = board[1]?.[f]?.type === "p" && board[1][f]?.color === "b"
    if (!wPawn) score -= 15
    if (!bPawn) score += 15
  }

  return score
}

/* ---------- AI Search ---------- */
let abortTime = 0

function orderMoves(ms: Move[]): Move[] {
  return ms.sort((a, b) => {
    const ca = a.captured ? PV[a.captured] : 0
    const cb = b.captured ? PV[b.captured] : 0
    const pa = a.promotion ? 900 : 0
    const pb = b.promotion ? 900 : 0
    return (cb + pb) - (ca + pa)
  })
}

/* Quiescence search: only captures, resolves tactical uncertainty at leaf nodes */
function quiesce(g: Chess, alpha: number, beta: number, maxing: boolean): number {
  if (Date.now() > abortTime) return evaluate(g)
  const standPat = evaluate(g)

  if (maxing) {
    if (standPat >= beta) return beta
    if (standPat > alpha) alpha = standPat
  } else {
    if (standPat <= alpha) return alpha
    if (standPat < beta) beta = standPat
  }

  const captures = (g.moves({ verbose: true }) as Move[]).filter(m => m.captured)
  const ordered = captures.sort((a, b) => (PV[b.captured!] ?? 0) - (PV[a.captured!] ?? 0))

  if (maxing) {
    for (const m of ordered) {
      g.move(m.san); const v = quiesce(g, alpha, beta, false); g.undo()
      if (v >= beta) return beta
      if (v > alpha) alpha = v
    }
    return alpha
  } else {
    for (const m of ordered) {
      g.move(m.san); const v = quiesce(g, alpha, beta, true); g.undo()
      if (v <= alpha) return alpha
      if (v < beta) beta = v
    }
    return beta
  }
}

function alphaBeta(g: Chess, depth: number, alpha: number, beta: number, maxing: boolean): number {
  if (Date.now() > abortTime) return quiesce(g, alpha, beta, maxing)
  if (depth === 0) return quiesce(g, alpha, beta, maxing)
  if (g.isGameOver()) return evaluate(g)

  const moves = orderMoves(g.moves({ verbose: true }) as Move[])

  if (maxing) {
    for (const m of moves) {
      g.move(m.san); const v = alphaBeta(g, depth - 1, alpha, beta, false); g.undo()
      if (v > alpha) alpha = v
      if (beta <= alpha) break
    }
    return alpha
  } else {
    for (const m of moves) {
      g.move(m.san); const v = alphaBeta(g, depth - 1, alpha, beta, true); g.undo()
      if (v < beta) beta = v
      if (beta <= alpha) break
    }
    return beta
  }
}

function pickMove(g: Chess, timeMs: number): Move | null {
  const moves = g.moves({ verbose: true }) as Move[]
  if (moves.length === 0) return null
  if (moves.length === 1) return moves[0]

  abortTime = Date.now() + timeMs

  /* Randomize move order once before scoring to break determinism */
  for (let i = moves.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[moves[i], moves[j]] = [moves[j], moves[i]]
  }

  const scored: { move: Move; score: number }[] = moves.map(m => ({ move: m, score: 0 }))
  let bestScore = -Infinity

  for (let depth = 3; depth <= 7; depth++) {
    if (Date.now() > abortTime) break
    let anyNew = false

    /* Search best-scored moves first */
    scored.sort((a, b) => a.score - b.score)

    for (const s of scored) {
      if (Date.now() > abortTime) break
      g.move(s.move.san)
      const v = -alphaBeta(g, depth - 1, -Infinity, -bestScore + 50, true)
      g.undo()
      if (v > bestScore) bestScore = v
      s.score = v
      anyNew = true
    }

    if (!anyNew) break
  }

  scored.sort((a, b) => a.score - b.score)

  /* Very narrow threshold: pick randomly among moves within 10 centipawns of best */
  const topScore = scored[0].score
  const candidates = scored.filter(s => s.score >= topScore - 10)
  return candidates[Math.floor(Math.random() * candidates.length)].move
}

/* ---------- Deep-copy helper ---------- */
function cloneGame(g: Chess): Chess {
  return new Chess(g.fen())
}

/* ---------- Component ---------- */
export default function ChessAI() {
  const { t } = useTranslation()
  const gameRef = useRef(new Chess())
  const [fen, setFen] = useState(gameRef.current.fen())
  const [selected, setSelected] = useState<Square | null>(null)
  const [legalSq, setLegalSq] = useState<Square[]>([])
  const [status, setStatus] = useState(t("games.whitesTurn"))
  const [thinking, setThinking] = useState(false)

  const update = useCallback(() => {
    const g = gameRef.current
    setFen(g.fen())
    setSelected(null)
    setLegalSq([])
    setThinking(false)
    if (g.isCheckmate()) setStatus(t("games.checkmate", { winner: g.turn() === "w" ? t("games.blacksWin") : t("games.whitesWin") }))
    else if (g.isStalemate()) setStatus(t("games.stalemate"))
    else if (g.isDraw()) setStatus(t("games.draw"))
    else if (g.isCheck()) setStatus(g.turn() === "w" ? t("games.whitesCheck") : t("games.blacksCheck"))
    else setStatus(g.turn() === "w" ? t("games.blackTurn") : t("games.whitesTurn"))
  }, [t])

  /* AI turn */
  useEffect(() => {
    const g = gameRef.current
    if (g.turn() !== "b" || g.isGameOver() || thinking) return
    setThinking(true)
    const timer = setTimeout(() => {
      const w = cloneGame(g)
      const best = pickMove(w, 3000)
      if (best) {
        g.move(best.san)
        update()
      } else {
        setThinking(false)
      }
    }, 100)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen])

  /* Player click */
  const click = useCallback(
    (s: Square) => {
      const g = gameRef.current
      if (g.turn() !== "w" || g.isGameOver() || thinking) return
      const piece = g.get(s)

      if (selected) {
        if (s === selected) { setSelected(null); setLegalSq([]); return }
        if (legalSq.includes(s)) {
          const ms = g.moves({ verbose: true, square: selected }) as Move[]
          const move = ms.find((m) => m.to === s)
          if (move?.isPromotion()) g.move({ from: selected, to: s, promotion: "q" })
          else g.move({ from: selected, to: s })
          update()
          return
        }
        if (piece?.color === "w") {
          setSelected(s)
          setLegalSq((g.moves({ square: s, verbose: true }) as Move[]).map((m) => m.to))
          return
        }
        setSelected(null); setLegalSq([])
        return
      }
      if (piece?.color === "w") {
        setSelected(s)
        setLegalSq((g.moves({ square: s, verbose: true }) as Move[]).map((m) => m.to))
      }
    },
    [selected, legalSq, thinking, update],
  )

  const newGame = useCallback(() => {
    gameRef.current.reset()
    setSelected(null); setLegalSq([])
    update()
  }, [update])

  const board = gameRef.current.board()

  return (
    <div style={{ maxWidth: 500, margin: "0 auto" }}>
      <div style={{ textAlign: "center", fontWeight: 600, fontSize: 15, padding: "6px 0", minHeight: 32 }}>
        {thinking ? t("games.thinking") : status}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", aspectRatio: "1", border: "2px solid #333", borderRadius: 2, overflow: "hidden", maxWidth: "100%" }}>
        {board.map((row, ri) =>
          row.map((piece, ci) => {
            const s = sq(ri, ci)
            const light = (ri + ci) % 2 === 0
            const isSel = selected === s
            const isLegal = legalSq.includes(s)
            const bg = isSel ? "#7fc97f" : isLegal && !piece ? "rgba(0,0,0,0.1)" : isLegal && piece ? "rgba(255,0,0,0.25)" : light ? "#f0d9b5" : "#b58863"
            return (
              <div key={s} onClick={() => click(s)}
                style={{ aspectRatio: "1", display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "min(5vw, 40px)", cursor: !thinking && (piece?.color === "w" || isLegal) ? "pointer" : "default",
                  backgroundColor: bg, position: "relative", userSelect: "none" }}>
                {piece && <span>{PIECES[piece.color + piece.type]}</span>}
                {isLegal && !piece && <span style={{ position: "absolute", width: "26%", height: "26%", borderRadius: "50%", backgroundColor: "rgba(0,0,0,0.2)" }} />}
              </div>
            )
          }),
        )}
      </div>

      <div style={{ textAlign: "center", padding: "10px 0" }}>
        <button onClick={newGame}
          style={{ padding: "8px 20px", fontSize: 14, fontWeight: 600, border: "1px solid #888", borderRadius: 6, cursor: "pointer", background: "#f5f5f5" }}>
          Nouvelle partie
        </button>
      </div>
    </div>
  )
}
