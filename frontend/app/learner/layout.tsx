"use client"

import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Bell, BookOpen, Compass, Gamepad2, Inbox, LayoutDashboard, MailQuestion, UserRound } from "lucide-react"
import { DashboardShell, type NavItem } from "@/components/dashboard-shell"
import "@/lib/i18n"

export default function LearnerLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const nav: NavItem[] = [
    { label: t("nav.dashboard"), href: "/learner", icon: LayoutDashboard },
    { label: t("nav.catalog"), href: "/learner/catalog", icon: Compass },
    { label: t("nav.myCourses"), href: "/learner/courses", icon: BookOpen },
    { label: t("nav.notifications"), href: "/learner/notifications", icon: Bell },
    { label: t("nav.messages"), href: "/learner/messages", icon: Inbox },
    { label: t("nav.contact"), href: "/learner/contact", icon: MailQuestion },
    { label: t("nav.profile"), href: "/learner/profile", icon: UserRound },
    { label: t("nav.games"), href: "/learner/games", icon: Gamepad2 },
  ]
  return (
    <DashboardShell role="LEARNER" navItems={nav}>
      {children}
    </DashboardShell>
  )
}
