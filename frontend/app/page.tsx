"use client"

import Link from "next/link"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { BookOpen, GraduationCap, BarChart3, Users, ShieldCheck, Bell } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

const features = [
  { icon: BookOpen, title: "Catalogue de cours", desc: "Parcourez, inscrivez-vous et suivez votre progression chapitre par chapitre." },
  { icon: GraduationCap, title: "Quiz interactifs", desc: "Évaluez vos connaissances avec des quiz chronométrés et une remédiation IA." },
  { icon: BarChart3, title: "Analytics", desc: "Tableaux de bord détaillés pour apprenants, enseignants et administrateurs." },
  { icon: Users, title: "Trois rôles", desc: "Espaces dédiés pour les apprenants, les enseignants et les administrateurs." },
  { icon: Bell, title: "Notifications", desc: "Restez informé en temps réel des mises à jour de vos cours." },
  { icon: ShieldCheck, title: "Sécurisé", desc: "Authentification basée sur les rôles et architecture microservices." },
]

export default function Home() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) router.replace(`/${user.role.toLowerCase()}`)
  }, [loading, user, router])

  return (
    <main className="min-h-screen bg-background">
      <header className="flex items-center justify-between px-4 py-4 md:px-8">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="size-5" />
          </div>
          <span className="text-lg font-semibold">EduPlatform</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" asChild>
            <Link href="/login">Connexion</Link>
          </Button>
          <Button asChild>
            <Link href="/register">Inscription</Link>
          </Button>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-16 text-center md:py-24">
        <span className="inline-flex items-center rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          Projet de fin d&apos;études — Architecture Microservices
        </span>
        <h1 className="mt-6 text-balance text-4xl font-bold tracking-tight md:text-5xl">
          La plateforme e-learning pour apprenants, enseignants et administrateurs
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-pretty text-base text-muted-foreground md:text-lg">
          Apprenez à votre rythme, créez et gérez des cours, et pilotez la plateforme depuis des espaces dédiés à chaque rôle.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/register">Commencer gratuitement</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/login">J&apos;ai déjà un compte</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <Card key={f.title}>
              <CardContent className="p-6">
                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <f.icon className="size-5" />
                </div>
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-6 text-center text-sm text-muted-foreground">
        EduPlatform — Plateforme E-Learning Microservices
      </footer>
    </main>
  )
}
