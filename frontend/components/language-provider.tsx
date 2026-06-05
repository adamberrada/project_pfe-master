"use client"

import { useEffect, type ReactNode } from "react"
import { useAuth } from "@/components/auth-provider"
import "@/lib/i18n"

import i18n from "@/lib/i18n"

const RTL_LANGS = ["ar"]

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()

  useEffect(() => {
    const lang = user?.language ?? "fr"
    i18n.changeLanguage(lang)
    document.documentElement.lang = lang
    document.documentElement.dir = RTL_LANGS.includes(lang) ? "rtl" : "ltr"
  }, [user?.language])

  return <>{children}</>
}
