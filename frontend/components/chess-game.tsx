"use client"

import { useState, useCallback, useEffect } from "react"
import { useTranslation } from "react-i18next"
import { Chess, type Square as ChessSquare, type Piece, type Move } from "chess.js"

/* ---------- Unicode piece symbols ---------- */
const PIECE_UNICODE: Record<string, string> = {
  wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙",
  bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟",
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"]

function squareToAlgebraic(row: number, col: number): ChessSquare {
  return (FILES[col] + (8 - row)) as ChessSquare
}

/* ---------- Props ---------- */
interface ChessGameProps {
  boardSize?: number
  lightColor?: string
  darkColor?: string
}

export default function ChessGame({
  boardSize = 400,
  lightColor = "#f0d9b5",
  darkColor = "#b58863",
}: ChessGameProps) {
  const [game] = useState(() => new Chess())
  const [fen, setFen] = useState(game.fen())
  const [selected, setSelected] = useState<ChessSquare | null>(null)
  const [legalSquares, setLegalSquares] = useState<ChessSquare[]>([])
  const [capturedWhite, setCapturedWhite] = useState<Piece[]>([])
  const [capturedBlack, setCapturedBlack] = useState<Piece[]>([])
  const { t } = useTranslation()
  const [status, setStatus] = useState(t("games.whitesTurn"))
  const [promotionPending, setPromotionPending] = useState<{
    from: ChessSquare
    to: ChessSquare
  } | null>(null)

  const updateGame = useCallback(
    (updated: Chess) => {
      setFen(updated.fen())
      setSelected(null)
      setLegalSquares([])

      /* Capture tracking */
      const history = updated.history({ verbose: true })
      const wCaptured: Piece[] = []
      const bCaptured: Piece[] = []
      for (const move of history) {
        if (move.captured) {
          if (move.color === "w") bCaptured.push({ color: move.captured as "w" | "b", type: move.captured as Piece["type"] })
          else wCaptured.push({ color: move.captured as "w" | "b", type: move.captured as Piece["type"] })
        }
      }
      setCapturedWhite(wCaptured)
      setCapturedBlack(bCaptured)

      /* Status */
      if (updated.isCheckmate()) {
        setStatus(t("games.checkmate", { winner: updated.turn() === "w" ? t("games.blacksWin") : t("games.whitesWin") }))
      } else if (updated.isStalemate()) {
        setStatus(t("games.stalemate"))
      } else if (updated.isDraw()) {
        setStatus(t("games.draw"))
      } else if (updated.isCheck()) {
        setStatus(updated.turn() === "w" ? t("games.whitesCheck") : t("games.blacksCheck"))
      } else {
        setStatus(updated.turn() === "w" ? t("games.blackTurn") : t("games.whitesTurn"))
      }
    },
    [],
  )

  /* Click a square */
  const handleSquareClick = useCallback(
    (sq: ChessSquare) => {
      if (promotionPending) return
      if (game.isGameOver()) return

      const piece = game.get(sq)

      /* If a piece is already selected */
      if (selected) {
        /* Clicking the same square deselects */
        if (sq === selected) {
          setSelected(null)
          setLegalSquares([])
          return
        }
        /* If the clicked square is a legal move */
        if (legalSquares.includes(sq)) {
          /* Check if this move is a pawn promotion */
          const moves = game.moves({ verbose: true, square: selected })
          const move = moves.find((m) => m.to === sq)
          if (move && move.isPromotion()) {
            setPromotionPending({ from: selected, to: sq })
            return
          }
          game.move({ from: selected, to: sq })
          updateGame(game)
          return
        }
        /* If clicking own piece, reselect */
        if (piece && piece.color === game.turn()) {
          setSelected(sq)
          const moves = game.moves({ square: sq, verbose: true }) as Move[]
          setLegalSquares(moves.map((m) => m.to))
          return
        }
        /* Otherwise deselect */
        setSelected(null)
        setLegalSquares([])
        return
      }

      /* No piece selected — select if own piece */
      if (piece && piece.color === game.turn()) {
        setSelected(sq)
        const moves = game.moves({ square: sq, verbose: true }) as Move[]
        setLegalSquares(moves.map((m) => m.to))
      }
    },
    [game, selected, legalSquares, promotionPending, updateGame],
  )

  /* Handle promotion choice */
  const promote = useCallback(
    (pieceType: Piece["type"]) => {
      if (!promotionPending) return
      game.move({ from: promotionPending.from, to: promotionPending.to, promotion: pieceType })
      setPromotionPending(null)
      updateGame(game)
    },
    [game, promotionPending, updateGame],
  )

  /* New game */
  const newGame = useCallback(() => {
    game.reset()
    setCapturedWhite([])
    setCapturedBlack([])
    updateGame(game)
  }, [game, updateGame])

  /* Build board rows */
  const board = game.board()
  const cellSize = Math.max(24, Math.floor(boardSize / 8))

  return (
    <div style={{ maxWidth: boardSize + 160, margin: "0 auto" }}>
      {/* Status */}
      <div
        style={{
          textAlign: "center",
          fontWeight: 600,
          fontSize: 16,
          padding: "8px 0",
        }}
      >
        {status}
      </div>

      <div
        style={{
          display: "flex",
          gap: 12,
          alignItems: "flex-start",
          justifyContent: "center",
          flexWrap: "wrap",
        }}
      >
        {/* Captured by White (black pieces taken by white) */}
        <div style={{ minWidth: 60, fontSize: 22, lineHeight: 1.4 }}>
          {capturedBlack.map((p, i) => (
            <span key={i}>{PIECE_UNICODE["b" + p.type]}</span>
          ))}
        </div>

        {/* Board */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(8, ${cellSize}px)`,
            gridTemplateRows: `repeat(8, ${cellSize}px)`,
            border: "2px solid #333",
            borderRadius: 2,
            overflow: "hidden",
          }}
        >
          {board.map((row, ri) =>
            row.map((piece, ci) => {
              const sq = squareToAlgebraic(ri, ci)
              const isLight = (ri + ci) % 2 === 0
              const isSelected = selected === sq
              const isLegal = legalSquares.includes(sq)
              const hasOwnPiece = piece && piece.color === game.turn()
              const bg = isSelected
                ? "#7fc97f"
                : isLegal && !piece
                  ? "rgba(0,0,0,0.1)"
                  : isLegal && piece
                    ? "rgba(255,0,0,0.25)"
                    : isLight
                      ? lightColor
                      : darkColor

              return (
                <div
                  key={sq}
                  onClick={() => handleSquareClick(sq)}
                  style={{
                    width: cellSize,
                    height: cellSize,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: cellSize * 0.75,
                    cursor: hasOwnPiece || isLegal ? "pointer" : "default",
                    backgroundColor: bg,
                    position: "relative",
                    userSelect: "none",
                  }}
                >
                  {piece && (
                    <span style={{ filter: isSelected ? "brightness(1.2)" : "none" }}>
                      {PIECE_UNICODE[piece.color + piece.type]}
                    </span>
                  )}
                  {isLegal && !piece && (
                    <span
                      style={{
                        position: "absolute",
                        width: cellSize * 0.26,
                        height: cellSize * 0.26,
                        borderRadius: "50%",
                        backgroundColor: "rgba(0,0,0,0.2)",
                        pointerEvents: "none",
                      }}
                    />
                  )}
                </div>
              )
            }),
          )}
        </div>

        {/* Captured by Black (white pieces taken by black) */}
        <div style={{ minWidth: 60, fontSize: 22, lineHeight: 1.4 }}>
          {capturedWhite.map((p, i) => (
            <span key={i}>{PIECE_UNICODE["w" + p.type]}</span>
          ))}
        </div>
      </div>

      {/* New Game button */}
      <div style={{ textAlign: "center", padding: "12px 0" }}>
        <button
          onClick={newGame}
          style={{
            padding: "8px 20px",
            fontSize: 14,
            fontWeight: 600,
            border: "1px solid #888",
            borderRadius: 6,
            cursor: "pointer",
            background: "#f5f5f5",
          }}
        >
          Nouvelle partie
        </button>
      </div>

      {/* Promotion dialog */}
      {promotionPending && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,0,0,0.4)",
            zIndex: 1000,
          }}
          onClick={() => setPromotionPending(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: 12,
              padding: "20px 24px",
              textAlign: "center",
              boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
            }}
          >
            <p style={{ margin: "0 0 12px", fontWeight: 600 }}>Promotion du pion</p>
            <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
              {(["q", "r", "b", "n"] as Piece["type"][]).map((pt) => {
                const color = game.turn()
                return (
                  <button
                    key={pt}
                    onClick={() => promote(pt)}
                    style={{
                      fontSize: 32,
                      width: 56,
                      height: 56,
                      border: "1px solid #ccc",
                      borderRadius: 8,
                      cursor: "pointer",
                      background: "#fafafa",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {PIECE_UNICODE[color + pt]}
                  </button>
                )
              })}
            </div>
            <p style={{ fontSize: 12, margin: "8px 0 0", color: "#888" }}>
              Choisissez une pièce
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
