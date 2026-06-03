"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { GraduationCap } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/components/auth-provider"
import type { Role } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Spinner } from "@/components/ui/spinner"
import { ThemeSelector } from "@/components/theme-selector"

const roleHome: Record<Role, string> = {
  LEARNER: "/learner",
  TEACHER: "/teacher",
  ADMIN: "/admin",
}

export default function LoginPage() {
  const { login } = useAuth()
  const router = useRouter()
  const [role, setRole] = useState<Role>("LEARNER")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(email, password, role)
      toast.success(`Bienvenue, ${user.name}`)
      router.replace(roleHome[user.role])
    } catch {
      toast.error("Échec de la connexion. Vérifiez vos identifiants.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-secondary px-4 py-10">
      <div className="absolute right-4 top-4">
        <ThemeSelector />
      </div>
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <GraduationCap className="size-6" />
          </div>
          <h1 className="text-xl font-semibold">EduPlatform</h1>
          <p className="text-sm text-muted-foreground">Connectez-vous à votre espace</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Connexion</CardTitle>
            <CardDescription>Sélectionnez votre rôle et identifiez-vous.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={role} onValueChange={(v) => setRole(v as Role)} className="mb-5">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="LEARNER">Apprenant</TabsTrigger>
                <TabsTrigger value="TEACHER">Enseignant</TabsTrigger>
                <TabsTrigger value="ADMIN">Admin</TabsTrigger>
              </TabsList>
              {(["LEARNER", "TEACHER", "ADMIN"] as const).map((r) => (
                <TabsContent key={r} value={r}>
                  <form onSubmit={handleSubmit} className="flex flex-col gap-4" suppressHydrationWarning>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.com" />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="password">Mot de passe</Label>
                      <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                    </div>
                    <Button type="submit" disabled={loading} className="w-full">
                      {loading && <Spinner className="size-4" />}
                      Se connecter
                    </Button>
                  </form>
                </TabsContent>
              ))}
            </Tabs>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Pas encore de compte ?{" "}
              <Link href="/register" className="font-medium text-primary hover:underline">
                Inscrivez-vous
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
