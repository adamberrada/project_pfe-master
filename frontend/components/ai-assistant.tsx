"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { X, Send, Bot, User, Loader2, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const AI_URL = "/backend/ai/api/internal/ai/chat"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: number
}

interface AiAssistantProps {
  courseId?: string
  lessonId?: string
}

export function AIAssistant({ courseId, lessonId }: AiAssistantProps = {}) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [available, setAvailable] = useState<boolean>(true)

  /* Check auth from localStorage */
  const storedUser = typeof window !== "undefined"
    ? JSON.parse(window.localStorage.getItem("edu_user") || "{}")
    : null
  const isLoggedIn = !!storedUser?.id

  useEffect(() => {
    if (!open) return
    if (messages.length > 0) return
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: isLoggedIn
          ? "Bonjour ! Je suis votre assistant IA EduPlatform.\n\nJe peux vous aider avec vos cours, expliquer des concepts, ou vous guider dans l'application. Posez-moi une question !"
          : "Bonjour ! Connectez-vous pour profiter de l'assistant IA EduPlatform.\n\nUne fois connecte, je pourrai vous aider avec vos cours, expliquer des concepts, ou vous guider dans l'application.",
        timestamp: Date.now(),
      },
    ])
  }, [open, isLoggedIn, messages.length])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, loading, scrollToBottom])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || loading) return

    if (!isLoggedIn) {
      setMessages((prev) => [
        ...prev,
        {
          id: `u${Date.now()}`,
          role: "user",
          content: text,
          timestamp: Date.now(),
        },
        {
          id: `login${Date.now()}`,
          role: "assistant",
          content:
            "Veuillez vous connecter d'abord pour utiliser l'assistant IA.\n\n➡️ [Cliquez ici pour vous connecter](/login)",
          timestamp: Date.now(),
        },
      ])
      setInput("")
      return
    }

    if (available === false) {
      setMessages((prev) => [
        ...prev,
        {
          id: `u${Date.now()}`,
          role: "user",
          content: text,
          timestamp: Date.now(),
        },
        {
          id: `err${Date.now()}`,
          role: "assistant",
          content:
            "Le service IA n'est pas disponible. Veuillez verifier que le serveur AI (port 8086) est demarre.",
          timestamp: Date.now(),
        },
      ])
      setInput("")
      return
    }

    const userMsg: Message = {
      id: `u${Date.now()}`,
      role: "user",
      content: text,
      timestamp: Date.now(),
    }

    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput("")
    setLoading(true)

    try {
      const apiHistory = newMessages
        .filter((m) => m.id !== "welcome")
        .map((m) => ({ role: m.role, content: m.content }))

      const headers: Record<string, string> = { "Content-Type": "application/json" }
      if (storedUser?.id) headers["X-User-Id"] = storedUser.id
      if (storedUser?.role) headers["X-User-Role"] = storedUser.role

      const res = await fetch(AI_URL, {
        method: "POST",
        headers,
        body: JSON.stringify({
          message: text,
          courseId: courseId || undefined,
          lessonId: lessonId || undefined,
          history: apiHistory,
        }),
      })

      if (!res.ok) {
        throw new Error(`AI service returned ${res.status}`)
      }

      const json = await res.json()
      const reply = json.data?.content || json.message || "Pas de reponse."

      setMessages((prev) => [
        ...prev,
        {
          id: `a${Date.now()}`,
          role: "assistant",
          content: reply,
          timestamp: Date.now(),
        },
      ])
    } catch (err) {
      console.error("AI chat error:", err)
      setMessages((prev) => [
        ...prev,
        {
          id: `err${Date.now()}`,
          role: "assistant",
          content:
            "Erreur de connexion au service IA. Verifiez que le serveur AI (port 8086) est accessible.",
          timestamp: Date.now(),
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "fixed bottom-6 right-6 z-50 flex size-14 items-center justify-center rounded-full shadow-xl transition-all duration-300",
          "bg-gradient-to-br from-violet-600 to-indigo-600 text-white",
          "hover:scale-110 hover:shadow-[0_0_24px_rgba(139,92,246,0.5)]",
          "active:scale-95",
          open && "from-rose-600 to-pink-600",
        )}
        aria-label={open ? "Fermer l'assistant" : "Ouvrir l'assistant"}
      >
        {!open && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-violet-400 opacity-20" />
        )}
        {open ? (
          <X className="size-6 transition-transform duration-300" />
        ) : (
          <Sparkles className="size-6" />
        )}
      </button>

      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => setOpen(false)}
      />

      {/* Sidebar Panel */}
      <div
        className={cn(
          "fixed right-0 top-0 z-50 flex h-full w-[380px] max-w-full flex-col",
          "border-l border-white/10 bg-gradient-to-b from-gray-950/95 to-gray-900/95 backdrop-blur-xl",
          "shadow-2xl transition-transform duration-300 ease-out",
          "max-sm:w-full",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600">
            <Bot className="size-5 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-white">AI Study Assistant</h2>
            <p className="text-xs text-gray-400">
              {available === false
                ? "Service IA indisponible"
                : loading
                  ? "Reponse en cours..."
                  : "Pret a vous aider"}
            </p>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <div className="flex flex-col gap-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                style={{ animation: "fadeSlideUp 0.3s ease-out" }}
                className={cn(
                  "flex gap-2",
                  msg.role === "user" ? "justify-end" : "justify-start",
                )}
              >
                {msg.role === "assistant" && (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-violet-600/20">
                    <Bot className="size-4 text-violet-400" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                    msg.role === "user"
                      ? "bg-violet-600 text-white rounded-br-md"
                      : "bg-white/10 text-gray-200 rounded-bl-md",
                  )}
                >
                  <div className="whitespace-pre-wrap break-words">
                    {msg.content.split(/(\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
                      const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
                      if (m) {
                        const href = m[2].startsWith("/") ? m[2] : m[2]
                        return (
                          <a
                            key={i}
                            href={href}
                            className="text-violet-400 underline hover:text-violet-300"
                          >
                            {m[1]}
                          </a>
                        )
                      }
                      return <span key={i}>{part}</span>
                    })}
                  </div>
                </div>
                {msg.role === "user" && (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gray-700">
                    <User className="size-4 text-gray-300" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-2" style={{ animation: "fadeSlideUp 0.3s ease-out" }}>
                <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-violet-600/20">
                  <Bot className="size-4 text-violet-400" />
                </div>
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-white/10 px-4 py-3">
                  <span className="size-1.5 animate-bounce rounded-full bg-gray-400 [animation-delay:0ms]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-gray-400 [animation-delay:150ms]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-gray-400 [animation-delay:300ms]" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input */}
        <div className="border-t border-white/10 px-4 py-3">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
            className="flex items-center gap-2"
            suppressHydrationWarning
          >
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                available === false
                  ? "Service IA indisponible"
                  : "Posez une question..."
              }
              disabled={loading || available === false}
              className="flex-1 border-white/10 bg-white/5 text-white placeholder:text-gray-500 focus-visible:ring-violet-500"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || loading || available === false}
              className="shrink-0 bg-violet-600 text-white hover:bg-violet-500"
            >
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
            </Button>
          </form>
        </div>
      </div>
    </>
  )
}
