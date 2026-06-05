"use client"

import Link from "next/link"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useTranslation } from "react-i18next"
import { BookOpen, GraduationCap, BarChart3, Users, ShieldCheck, Bell, QrCode } from "lucide-react"
import { QrCodeButton } from "@/components/qr-code"
import { ParticleNetwork } from "@/components/particle-network"
import { useAuth } from "@/components/auth-provider"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import "@/lib/i18n"

const features = [
  { icon: BookOpen, titleKey: "landing.features.catalog.title", descKey: "landing.features.catalog.desc" },
  { icon: GraduationCap, titleKey: "landing.features.quizzes.title", descKey: "landing.features.quizzes.desc" },
  { icon: BarChart3, titleKey: "landing.features.analytics.title", descKey: "landing.features.analytics.desc" },
  { icon: Users, titleKey: "landing.features.roles.title", descKey: "landing.features.roles.desc" },
  { icon: Bell, titleKey: "landing.features.notifications.title", descKey: "landing.features.notifications.desc" },
  { icon: ShieldCheck, titleKey: "landing.features.security.title", descKey: "landing.features.security.desc" },
]

export default function Home() {
  const { user, loading } = useAuth()
  const { t } = useTranslation()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) router.replace(`/${user.role.toLowerCase()}`)
  }, [loading, user, router])

  return (
    <main className="relative min-h-screen">
      <ParticleNetwork />

      <header className="relative z-10 flex items-center justify-between border-b border-white/5 bg-black/20 px-4 py-4 backdrop-blur-md md:px-8">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-700 shadow-lg shadow-violet-500/25 ring-1 ring-white/20">
            <GraduationCap className="size-5 text-white" />
          </div>
          <span className="text-lg font-semibold text-white">{t("common.appName")}</span>
        </div>
        <div className="flex items-center gap-2">
          <QrCodeButton />
          <Button variant="ghost" asChild className="text-white/70 hover:bg-white/5 hover:text-white">
            <Link href="/login">{t("landing.login")}</Link>
          </Button>
          <Button asChild className="bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg shadow-violet-600/20 hover:from-violet-500 hover:to-purple-500">
            <Link href="/register">{t("landing.register")}</Link>
          </Button>
        </div>
      </header>

      <section className="relative z-10 mx-auto max-w-5xl px-4 py-20 text-center md:py-28">
        <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-white/60 backdrop-blur-sm">
          {t("landing.badge")}
        </span>
        <h1 className="mt-6 text-balance text-4xl font-bold tracking-tight text-white md:text-5xl">
          {t("landing.headline")}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-pretty text-base text-white/50 md:text-lg">
          {t("landing.subheadline")}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" asChild className="bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-purple-500">
            <Link href="/register">{t("landing.startFree")}</Link>
          </Button>
          <Button size="lg" variant="outline" asChild className="border-white/10 bg-white/5 text-white/80 backdrop-blur-sm hover:bg-white/10 hover:text-white">
            <Link href="/login">{t("landing.haveAccount")}</Link>
          </Button>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <Card key={f.titleKey} className="border-white/10 bg-black/30 shadow-lg shadow-black/20 backdrop-blur-sm transition-all duration-300 hover:border-violet-500/30 hover:shadow-violet-500/10">
              <CardContent className="p-6">
                <div className="flex size-10 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500/20 to-purple-700/20 ring-1 ring-white/10">
                  <f.icon className="size-5 text-violet-400" />
                </div>
                <h3 className="mt-4 font-semibold text-white/90">{t(f.titleKey)}</h3>
                <p className="mt-1 text-sm text-white/40">{t(f.descKey)}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/5 py-6 text-center text-sm text-white/30">
        <Link href="/faq" className="hover:text-violet-400 transition-colors">FAQ</Link>
        <span className="mx-3">·</span>
        {t("landing.footer")}
      </footer>
    </main>
  )
}
