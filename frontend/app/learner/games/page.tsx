"use client"

import { useState } from "react"
import { useTranslation } from "react-i18next"
import { ChessKnight, Grid3X3, Puzzle, LayoutGrid, ArrowLeft, Bot, Users } from "lucide-react"
import ChessAI from "@/components/games/chess-ai"
import ChessGame from "@/components/chess-game"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import "@/lib/i18n"

type GameId = "chess" | "memory" | "tictactoe" | "game2048"
type ChessMode = "ai" | "local" | null

interface GameEntry {
  id: GameId
  titleKey: string
  descKey: string
  icon: React.ReactNode
  comingSoon: boolean
}

export default function LearnerGamesPage() {
  const { t } = useTranslation()
  const [activeGame, setActiveGame] = useState<GameId | null>(null)
  const [chessMode, setChessMode] = useState<ChessMode>(null)

  const GAMES: GameEntry[] = [
    {
      id: "chess",
      titleKey: "games.chess",
      descKey: "games.chessDesc",
      icon: <ChessKnight className="size-10" />,
      comingSoon: false,
    },
    {
      id: "memory",
      titleKey: "games.memory",
      descKey: "games.memoryDesc",
      icon: <Grid3X3 className="size-10" />,
      comingSoon: true,
    },
    {
      id: "tictactoe",
      titleKey: "games.tictactoe",
      descKey: "games.tictactoeDesc",
      icon: <Puzzle className="size-10" />,
      comingSoon: true,
    },
    {
      id: "game2048",
      titleKey: "games.game2048",
      descKey: "games.game2048Desc",
      icon: <LayoutGrid className="size-10" />,
      comingSoon: true,
    },
  ]

  if (activeGame === "chess" && chessMode === "ai") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => { setActiveGame(null); setChessMode(null) }}>
            <ArrowLeft className="size-4" /> {t("common.back")}
          </Button>
          <PageHeader title={t("games.chessVsAI")} description={t("games.chessVsAIDesc")} />
        </div>
        <ChessAI />
      </div>
    )
  }

  if (activeGame === "chess" && chessMode === "local") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => { setActiveGame(null); setChessMode(null) }}>
            <ArrowLeft className="size-4" /> {t("common.back")}
          </Button>
          <PageHeader title={t("games.chessLocal")} description={t("games.chessLocalDesc")} />
        </div>
        <ChessGame />
      </div>
    )
  }

  /* Mode picker for chess */
  if (activeGame === "chess" && !chessMode) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setActiveGame(null)}>
            <ArrowLeft className="size-4" /> {t("common.back")}
          </Button>
          <PageHeader title={t("games.chess")} description={t("games.chooseMode")} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="cursor-pointer transition-all hover:border-primary hover:shadow-lg" onClick={() => setChessMode("ai")}>
            <CardHeader className="flex flex-col items-center gap-3 pb-2 text-center">
              <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Bot className="size-8" />
              </div>
              <CardTitle className="text-base">{t("games.vsAI")}</CardTitle>
              <CardDescription className="text-xs">{t("games.vsAIDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="pb-4 text-center">
              <span className="rounded-full bg-green-100 px-3 py-1 text-[10px] font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                {t("games.available")}
              </span>
            </CardContent>
          </Card>
          <Card className="cursor-pointer transition-all hover:border-primary hover:shadow-lg" onClick={() => setChessMode("local")}>
            <CardHeader className="flex flex-col items-center gap-3 pb-2 text-center">
              <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Users className="size-8" />
              </div>
              <CardTitle className="text-base">{t("games.local2p")}</CardTitle>
              <CardDescription className="text-xs">{t("games.local2pDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="pb-4 text-center">
              <span className="rounded-full bg-green-100 px-3 py-1 text-[10px] font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                {t("games.available")}
              </span>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("games.title")} description={t("games.description")} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {GAMES.map((game) => (
          <Card
            key={game.id}
            className={`cursor-pointer transition-all hover:shadow-lg ${
              game.comingSoon ? "opacity-60 pointer-events-none" : "hover:border-primary"
            }`}
            onClick={() => !game.comingSoon && setActiveGame(game.id)}
          >
            <CardHeader className="flex flex-col items-center gap-2 pb-2 text-center">
              <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                {game.icon}
              </div>
              <CardTitle className="text-base">{t(game.titleKey)}</CardTitle>
              <CardDescription className="text-xs">{t(game.descKey)}</CardDescription>
            </CardHeader>
            <CardContent className="pb-4 text-center">
              {game.comingSoon && (
                <span className="rounded-full bg-muted px-3 py-1 text-[10px] font-medium text-muted-foreground">
                  {t("games.comingSoon")}
                </span>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
