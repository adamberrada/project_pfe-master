"use client"

import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Bell, BookOpen, FolderTree, LayoutDashboard, Mail, Settings, UserRound, Users } from "lucide-react"
import { DashboardShell } from "@/components/dashboard-shell"
import "@/lib/i18n"

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const navItems = [
    { label: t("nav.dashboard"), href: "/admin", icon: LayoutDashboard },
    { label: t("nav.users"), href: "/admin/users", icon: Users },
    { label: t("nav.courses"), href: "/admin/courses", icon: BookOpen },
    { label: t("nav.categories"), href: "/admin/categories", icon: FolderTree },
    { label: t("nav.contacts"), href: "/admin/contacts", icon: Mail },
    { label: t("nav.notifications"), href: "/admin/notifications", icon: Bell },
    { label: t("nav.platform"), href: "/admin/platform", icon: Settings },
    { label: t("nav.profile"), href: "/admin/profile", icon: UserRound },
  ]
  return (
    <DashboardShell role="ADMIN" navItems={navItems}>
      <div className="mx-auto w-full max-w-7xl">{children}</div>
    </DashboardShell>
  )
}
