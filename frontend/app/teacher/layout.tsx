"use client"

import type { ReactNode } from "react"
import { BarChart3, Bell, BookOpen, LayoutDashboard, MessageSquare, User, Users } from "lucide-react"
import { DashboardShell, type NavItem } from "@/components/dashboard-shell"

const nav: NavItem[] = [
  { label: "Tableau de bord", href: "/teacher", icon: LayoutDashboard },
  { label: "Mes cours", href: "/teacher/courses", icon: BookOpen },
  { label: "Étudiants", href: "/teacher/students", icon: Users },
  { label: "Analytics", href: "/teacher/analytics", icon: BarChart3 },
  { label: "Notifications", href: "/teacher/notifications", icon: Bell },
  { label: "Contact", href: "/teacher/contact", icon: MessageSquare },
  { label: "Profil", href: "/teacher/profile", icon: User },
]

export default function TeacherLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell role="TEACHER" navItems={nav}>
      {children}
    </DashboardShell>
  )
}
