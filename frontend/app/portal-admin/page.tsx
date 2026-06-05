"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslation } from "react-i18next"
import { Shield } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/components/auth-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { ThemeSelector } from "@/components/theme-selector"
import { ParticleNetwork } from "@/components/particle-network"
import "@/lib/i18n"

export default function PortalAdminLoginPage() {
  const { login } = useAuth()
  const { t } = useTranslation()
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(email, password, "ADMIN")
      toast.success(t("auth.welcomeToast", { name: user.name }))
      router.replace("/admin")
    } catch {
      toast.error(t("auth.loginError"))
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
          <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-red-600 to-red-800 shadow-lg shadow-red-600/25 ring-1 ring-white/20">
            <Shield className="size-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">{t("common.appName")}</h1>
          <p className="text-sm text-white/60">Administration</p>
        </div>
        <Card className="border-white/10 bg-black/40 shadow-2xl shadow-black/40 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-white">Admin Portal</CardTitle>
            <CardDescription className="text-white/50">Restricted access</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="email" className="text-white/70">{t("auth.email")}</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("auth.emailPlaceholder")} className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:ring-red-500/50" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="password" className="text-white/70">{t("auth.password")}</Label>
                <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("auth.passwordPlaceholder")} className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:ring-red-500/50" />
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-red-600 to-red-800 text-white shadow-lg shadow-red-600/20 hover:from-red-500 hover:to-red-700">
                {loading && <Spinner className="size-4" />}
                {t("auth.signIn")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
