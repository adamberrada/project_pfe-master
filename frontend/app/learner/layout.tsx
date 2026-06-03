"use client"

import type { ReactNode } from "react"
import { Bell, BookOpen, Compass, Inbox, LayoutDashboard, MailQuestion, UserRound } from "lucide-react"
import { DashboardShell, type NavItem } from "@/components/dashboard-shell"

const nav: NavItem[] = [
  { label: "Tableau de bord", href: "/learner", icon: LayoutDashboard },
  { label: "Catalogue", href: "/learner/catalog", icon: Compass },
  { label: "Mes cours", href: "/learner/courses", icon: BookOpen },
  { label: "Notifications", href: "/learner/notifications", icon: Bell },
  { label: "Mes messages", href: "/learner/messages", icon: Inbox },
  { label: "Contact", href: "/learner/contact", icon: MailQuestion },
  { label: "Profil", href: "/learner/profile", icon: UserRound },
]

export default function LearnerLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell role="LEARNER" navItems={nav}>
      {children}
    </DashboardShell>
  )
}
