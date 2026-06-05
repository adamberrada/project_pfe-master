"use client"

import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { BarChart3, Bell, BookOpen, LayoutDashboard, MessageSquare, User, Users } from "lucide-react"
import { DashboardShell, type NavItem } from "@/components/dashboard-shell"
import "@/lib/i18n"

export default function TeacherLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const nav: NavItem[] = [
    { label: t("nav.dashboard"), href: "/teacher", icon: LayoutDashboard },
    { label: t("nav.myCourses"), href: "/teacher/courses", icon: BookOpen },
    { label: t("nav.students"), href: "/teacher/students", icon: Users },
    { label: t("nav.analytics"), href: "/teacher/analytics", icon: BarChart3 },
    { label: t("nav.notifications"), href: "/teacher/notifications", icon: Bell },
    { label: t("nav.contact"), href: "/teacher/contact", icon: MessageSquare },
    { label: t("nav.profile"), href: "/teacher/profile", icon: User },
  ]
  return (
    <DashboardShell role="TEACHER" navItems={nav}>
      {children}
    </DashboardShell>
  )
}
