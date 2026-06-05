"use client"

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import { authApi, clearAuthFlag, isLoggedIn, setAuthFlag, type Role, type User } from "@/lib/api"

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string, role?: Role) => Promise<User>
  register: (name: string, email: string, password: string, role: Role) => Promise<User>
  logout: () => Promise<void>
  updateUser: (user: User) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)
const STORAGE_KEY = "edu_user"

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const cached = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null
    let cachedUser: User | null = null
    if (cached) {
      try {
        cachedUser = JSON.parse(cached)
        setUser(cachedUser)
        // Show UI immediately with cached session; refresh profile in background.
        setLoading(false)
      } catch {
        window.localStorage.removeItem(STORAGE_KEY)
      }
    }

    if (!isLoggedIn()) {
      setLoading(false)
      return
    }
    authApi
      .me()
      .then((u) => {
        setUser(u)
        if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, JSON.stringify(u))
      })
      .catch(() => {
        // me() failed (backend down). If we had a cached user, keep it so the
        // user can continue working. Only force-logout when no cached session exists.
        if (!cachedUser) {
          clearAuthFlag()
          setUser(null)
          if (typeof window !== "undefined") window.localStorage.removeItem(STORAGE_KEY)
        }
      })
  }, [])

  const persist = useCallback((u: User | null) => {
    setUser(u)
    if (typeof window !== "undefined") {
      if (u) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(u))
      else window.localStorage.removeItem(STORAGE_KEY)
    }
  }, [])

  const login = useCallback(
    async (email: string, password: string, role?: Role) => {
      const u = await authApi.login({ email, password, role })
      setAuthFlag()
      persist(u)
      return u
    },
    [persist],
  )

  const register = useCallback(
    async (name: string, email: string, password: string, role: Role) => {
      // Security: admin accounts can never be self-registered.
      const safeRole: Role = role === "ADMIN" ? "LEARNER" : role
      const u = await authApi.register({ name, email, password, role: safeRole })
      setAuthFlag()
      persist(u)
      return u
    },
    [persist],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      persist(null)
    }
  }, [persist])

  const updateUser = useCallback((u: User) => persist(u), [persist])

  return <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
