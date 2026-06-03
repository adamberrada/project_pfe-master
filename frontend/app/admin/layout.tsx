"use client"

import type { ReactNode } from "react"
import { Bell, BookOpen, FolderTree, LayoutDashboard, Mail, Settings, UserRound, Users } from "lucide-react"
import { DashboardShell } from "@/components/dashboard-shell"

const navItems = [
  { label: "Tableau de bord", href: "/admin", icon: LayoutDashboard },
  { label: "Utilisateurs", href: "/admin/users", icon: Users },
  { label: "Cours", href: "/admin/courses", icon: BookOpen },
  { label: "Catégories", href: "/admin/categories", icon: FolderTree },
  { label: "Messages", href: "/admin/contacts", icon: Mail },
  { label: "Notifications", href: "/admin/notifications", icon: Bell },
  { label: "Plateforme", href: "/admin/platform", icon: Settings },
  { label: "Profil", href: "/admin/profile", icon: UserRound },
]

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell role="ADMIN" navItems={navItems}>
      <div className="mx-auto w-full max-w-7xl">{children}</div>
    </DashboardShell>
  )
}
