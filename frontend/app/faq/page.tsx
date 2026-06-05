"use client"

import { useTranslation } from "react-i18next"
import { HelpCircle, GraduationCap } from "lucide-react"
import Link from "next/link"
import useSWR from "swr"
import { platformApi } from "@/lib/api"
import { ParticleNetwork } from "@/components/particle-network"
import { ThemeSelector } from "@/components/theme-selector"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import "@/lib/i18n"

export default function FaqPage() {
  const { t } = useTranslation()
  const { data: faqs, isLoading } = useSWR("public-faq", () => platformApi.getFaq())

  return (
    <main className="relative min-h-screen">
      <ParticleNetwork />
      <div className="absolute right-4 top-4 z-10">
        <ThemeSelector />
      </div>

      <header className="relative z-10 flex items-center justify-between border-b border-white/5 bg-black/20 px-4 py-4 backdrop-blur-md md:px-8">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-700 shadow-lg shadow-violet-500/25 ring-1 ring-white/20">
            <GraduationCap className="size-5 text-white" />
          </div>
          <span className="text-lg font-semibold text-white">{t("common.appName")}</span>
        </Link>
        <Button variant="ghost" asChild className="text-white/70 hover:bg-white/5 hover:text-white">
          <Link href="/login">{t("landing.login")}</Link>
        </Button>
      </header>

      <section className="relative z-10 mx-auto max-w-3xl px-4 py-16">
        <div className="mb-12 flex flex-col items-center gap-3 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 shadow-lg shadow-violet-500/25 ring-1 ring-white/20">
            <HelpCircle className="size-7 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">FAQ</h1>
          <p className="text-sm text-white/50">Questions fréquemment posées</p>
        </div>

        {isLoading ? (
          <p className="text-center text-white/40">Chargement...</p>
        ) : faqs?.length === 0 ? (
          <p className="text-center text-white/40">Aucune question pour le moment.</p>
        ) : (
          <Accordion type="single" collapsible className="space-y-3">
            {faqs?.map((faq) => (
              <AccordionItem key={faq.id} value={faq.id} className="rounded-lg border border-white/10 bg-black/30 px-5">
                <AccordionTrigger className="text-left text-white/90 hover:text-white no-underline hover:no-underline [&>svg]:text-violet-400">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-white/60">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </section>

      <footer className="relative z-10 border-t border-white/5 py-6 text-center text-sm text-white/30">
        {t("landing.footer")}
      </footer>
    </main>
  )
}
