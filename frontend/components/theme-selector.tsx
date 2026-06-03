"use client"

import { useTheme } from "next-themes"
import { Paintbrush } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const themes = [
  { value: "default", label: "Defaut", light: "oklch(0.52 0.18 256)" },
  { value: "nord", label: "Nord", light: "oklch(0.55 0.12 240)" },
  { value: "dracula", label: "Dracula", light: "oklch(0.55 0.2 320)" },
  { value: "tokyo", label: "Tokyo Night", light: "oklch(0.55 0.18 260)" },
  { value: "gruvbox", label: "Gruvbox", light: "oklch(0.5 0.15 50)" },
  { value: "cyberpunk", label: "Cyberpunk", light: "oklch(0.6 0.25 330)" },
]

export function ThemeSelector() {
  const { theme, setTheme, resolvedTheme } = useTheme()

  const colorTheme = typeof window !== "undefined"
    ? document.documentElement.className
        .split(" ")
        .find((c) => themes.some((t) => c === `theme-${t.value}`))
        ?.replace("theme-", "") ?? "default"
    : "default"

  function setColorTheme(value: string) {
    const html = document.documentElement
    html.classList.remove(...themes.map((t) => `theme-${t.value}`))
    if (value !== "default") html.classList.add(`theme-${value}`)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Themes">
          <Paintbrush className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuRadioGroup value={colorTheme} onValueChange={setColorTheme}>
          {themes.map((t) => (
            <DropdownMenuRadioItem key={t.value} value={t.value} className="gap-3">
              <span
                className="size-4 shrink-0 rounded-full border"
                style={{ backgroundColor: t.light }}
              />
              {t.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={theme === "dark" ? "dark" : "light"}
          onValueChange={(v) => setTheme(v)}
        >
          <DropdownMenuRadioItem value="light">Mode clair</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">Mode sombre</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
