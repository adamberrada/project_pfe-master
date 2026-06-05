"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTranslation } from "react-i18next"
import {
  type LucideIcon,
  Bell,
  GraduationCap,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { notificationApi, request, type Role } from "@/lib/api"
import { getMaintenance, MAINTENANCE_EVENT, setMaintenance } from "@/lib/maintenance"
import { getBranding, BRANDING_EVENT, type Branding } from "@/lib/branding"
import { MaintenanceScreen } from "@/components/maintenance-screen"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { ThemeSelector } from "@/components/theme-selector"
import { FloatingPomodoro } from "@/components/floating-pomodoro"
import { QrCodeButton } from "@/components/qr-code"
import { SidebarParticles } from "@/components/sidebar-particles"
import { GlobalSearch } from "@/components/global-search"
import "@/lib/i18n"

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
}

export function DashboardShell({
  role,
  navItems,
  children,
}: {
  role: Role
  navItems: NavItem[]
  children: ReactNode
}) {
  const { user, loading, logout } = useAuth()
  const { t } = useTranslation()
  const router = useRouter()
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [unread, setUnread] = useState(0)
  const [maintenance, setMaintenanceState] = useState(false)
  const [branding, setBrandingState] = useState<Branding>({ logo: null, name: null })

  const roleLabels: Record<Role, string> = {
    LEARNER: t("shell.learner"),
    TEACHER: t("shell.teacher"),
    ADMIN: t("shell.admin"),
  }

  useEffect(() => {
    if (!loading && (!user || user.role !== role)) {
      router.replace("/login")
    }
  }, [loading, user, role, router])

  useEffect(() => {
    const sync = () => setBrandingState(getBranding())
    sync()
    window.addEventListener(BRANDING_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(BRANDING_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  useEffect(() => {
    const sync = () => setMaintenanceState(getMaintenance())
    sync()

    async function verifyWithBackend() {
      try {
        const res = await request<{ maintenanceMode: boolean }>("platform", "/api/public/platform/maintenance", { mock: null })
        if (res && !res.maintenanceMode) {
          setMaintenance(false)
          setMaintenanceState(false)
        }
      } catch {
        // backend unreachable — rely on localStorage
      }
    }
    verifyWithBackend()

    window.addEventListener(MAINTENANCE_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(MAINTENANCE_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  useEffect(() => {
    if (!user?.id) return
    let active = true

    const refreshUnread = () => {
      notificationApi
        .list()
        .then((list) => {
          if (active) setUnread(list.filter((n) => !n.read).length)
        })
        .catch(() => {
          if (active) setUnread(0)
        })
    }

    refreshUnread()
    const intervalId = window.setInterval(refreshUnread, 5000)
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [user?.id])

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  if (maintenance && role !== "ADMIN") {
    return <MaintenanceScreen />
  }

  const notificationsHref = `/${role.toLowerCase()}/notifications`
  const sidebarWidth = sidebarOpen ? "w-64" : "w-16"

  function isActive(href: string) {
    const base = `/${role.toLowerCase()}`
    if (href === base) return pathname === base
    return pathname.startsWith(href)
  }

  const SidebarContent = (
    <div className="flex h-full flex-col gap-2">
      {/* Logo area */}
      <div className={cn("flex items-center gap-3 px-4 py-5", !sidebarOpen && "justify-center px-0")}>
        {branding.logo ? (
          <img
            src={branding.logo || "/placeholder.svg"}
            alt="Logo"
            className="size-9 shrink-0 rounded-lg object-cover"
          />
        ) : (
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <GraduationCap className="size-5" />
          </div>
        )}
        {sidebarOpen && (
          <div className="min-w-0 leading-tight transition-opacity duration-200">
            <p className="truncate text-sm font-semibold text-sidebar-foreground">
              {branding.name || t("common.appName")}
            </p>
            <p className="truncate text-xs text-sidebar-foreground/60">{roleLabels[role]}</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-1 px-3">
        {navItems.map((item) => {
          const active = isActive(item.href)
          const content = (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                sidebarOpen ? "px-3" : "justify-center px-2",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <item.icon className="size-4 shrink-0" />
              {sidebarOpen && <span className="truncate">{item.label}</span>}
            </Link>
          )

          if (!sidebarOpen) {
            return (
              <Tooltip key={item.href} delayDuration={0}>
                <TooltipTrigger asChild>{content}</TooltipTrigger>
                <TooltipContent side="right" className="ml-2">
                  {item.label}
                </TooltipContent>
              </Tooltip>
            )
          }
          return content
        })}
      </nav>

      {/* User area */}
      <div className={cn("border-t border-sidebar-border p-3", !sidebarOpen && "flex flex-col items-center gap-2")}>
        <div className={cn("flex items-center gap-3 rounded-md px-2 py-2", !sidebarOpen && "justify-center px-0")}>
          <Avatar className="size-8 shrink-0">
            <AvatarImage src={user.avatarUrl || "/placeholder.svg"} alt={user.name} />
            <AvatarFallback className="bg-sidebar-accent text-xs text-sidebar-accent-foreground">
              {user.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          {sidebarOpen && (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-medium text-sidebar-foreground">{user.name}</p>
              <p className="truncate text-xs text-sidebar-foreground/60">{user.email}</p>
            </div>
          )}
        </div>
        <Button
          variant="ghost"
          className={cn(
            "mt-1 text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            sidebarOpen ? "w-full justify-start gap-3" : "w-full justify-center px-0",
          )}
          onClick={async () => {
            try { await logout() } catch { /* cleanup done */ }
            router.replace("/login")
          }}
        >
          <LogOut className="size-4 shrink-0" />
          {sidebarOpen && <span>{t("shell.logout")}</span>}
        </Button>
      </div>
    </div>
  )

  return (
    <TooltipProvider>
    <div className="min-h-screen bg-background">
      {/* Desktop fixed sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-30 hidden h-screen flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 ease-in-out lg:flex",
          sidebarWidth,
        )}
      >
        <div className="relative h-full overflow-hidden">
          <SidebarParticles />
          {SidebarContent}
        </div>
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 border-0 bg-sidebar p-0">
          <SheetTitle className="sr-only">{t("nav.navigation")}</SheetTitle>
          <div className="relative h-full overflow-hidden">
            <SidebarParticles />
            {SidebarContent}
          </div>
        </SheetContent>
      </Sheet>

      {/* Main area */}
      <div
        className={cn(
          "flex min-h-screen flex-col transition-all duration-300 ease-in-out",
          "lg:ml-64",
          !sidebarOpen && "lg:ml-16",
        )}
      >
        {/* Header */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur">
          <div className="flex items-center gap-2">
            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label={t("shell.menu")}
            >
              <Menu className="size-5" />
            </Button>

            {/* Desktop sidebar toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={sidebarOpen ? t("shell.collapseMenu") : t("shell.expandMenu")}
            >
              {sidebarOpen ? <PanelLeftClose className="size-5" /> : <PanelLeftOpen className="size-5" />}
            </Button>
          </div>

          <div className="flex flex-1 items-center justify-center px-4">
            <GlobalSearch />
          </div>
          <div className="flex items-center gap-2">
            <FloatingPomodoro />
            <ThemeSelector />
            <QrCodeButton />
            <Link href={notificationsHref} className="relative">
              <Button variant="ghost" size="icon" aria-label={t("nav.notifications")}>
                <Bell className="size-5" />
              </Button>
              {unread > 0 && (
                <Badge className="absolute -right-0.5 -top-0.5 size-5 justify-center rounded-full p-0 text-[10px]">
                  {unread}
                </Badge>
              )}
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
    </TooltipProvider>
  )
}
