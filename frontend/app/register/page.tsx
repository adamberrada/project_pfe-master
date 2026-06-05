"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTranslation } from "react-i18next"
import { GraduationCap } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/components/auth-provider"
import type { Role } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Spinner } from "@/components/ui/spinner"
import { ThemeSelector } from "@/components/theme-selector"
import { ParticleNetwork } from "@/components/particle-network"
import "@/lib/i18n"

const roleHome: Record<Role, string> = {
  LEARNER: "/learner",
  TEACHER: "/teacher",
  ADMIN: "/admin",
}

export default function RegisterPage() {
  const { register } = useAuth()
  const { t } = useTranslation()
  const router = useRouter()
  const [role, setRole] = useState<Role>("LEARNER")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await register(name, email, password, role)
      toast.success(t("auth.registerSuccess"))
      router.replace(roleHome[user.role])
    } catch {
      toast.error(t("auth.registerError"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <ParticleNetwork />
      <div className="absolute right-4 top-4 z-10">
        <ThemeSelector />
      </div>
      <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 shadow-lg shadow-violet-500/25 ring-1 ring-white/20">
            <GraduationCap className="size-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">{t("common.appName")}</h1>
          <p className="text-sm text-white/60">{t("auth.registerPrompt")}</p>
        </div>
        <Card className="border-white/10 bg-black/40 shadow-2xl shadow-black/40 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-white">{t("auth.registerTitle")}</CardTitle>
            <CardDescription className="text-white/50">{t("auth.registerSubtitle")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={role} onValueChange={(v) => setRole(v as Role)} className="mb-5">
              <TabsList className="grid w-full grid-cols-2 border-white/10 bg-white/5">
                <TabsTrigger value="LEARNER" className="text-white/60 data-[state=active]:bg-white/10 data-[state=active]:text-white">{t("auth.learner")}</TabsTrigger>
                <TabsTrigger value="TEACHER" className="text-white/60 data-[state=active]:bg-white/10 data-[state=active]:text-white">{t("auth.teacher")}</TabsTrigger>
              </TabsList>
            </Tabs>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4" suppressHydrationWarning>
              <div className="flex flex-col gap-2">
                <Label htmlFor="name" className="text-white/70">{t("auth.fullName")}</Label>
                <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder={t("auth.namePlaceholder")} className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:ring-violet-500/50" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="email" className="text-white/70">{t("auth.email")}</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("auth.emailPlaceholder")} className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:ring-violet-500/50" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="password" className="text-white/70">{t("auth.password")}</Label>
                <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("auth.passwordPlaceholder")} className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:ring-violet-500/50" />
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg shadow-violet-600/20 hover:from-violet-500 hover:to-purple-500">
                {loading && <Spinner className="size-4" />}
                {t("auth.createAccount")}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-white/50">
              {t("auth.hasAccount")}{" "}
              <Link href="/login" className="font-medium text-violet-400 transition-colors hover:text-violet-300">
                {t("auth.signInLink")}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
