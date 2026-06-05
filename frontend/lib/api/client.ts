import { API_TIMEOUT_MS, SERVICES, USE_MOCK_FALLBACK, type ServiceName } from "./config"
import { clearAuthFlag } from "./token"
import type { Role, User } from "./types"

const USER_KEY = "edu_user"

/** Reads the cached user from localStorage (set by AuthProvider after login). */
export function getStoredUser(): User | null {
  if (typeof window === "undefined") return null
  const raw = window.localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}

/**
 * Spring Boot services may wrap payloads as `{ success, message, data }`.
 * Unwraps `data` when present so callers receive the DTO the frontend expects.
 */
function unwrapPayload<T>(json: unknown): T {
  if (json && typeof json === "object") {
    const envelope = json as Record<string, unknown>
    if (envelope.success === true && "data" in envelope) {
      return envelope.data as T
    }
  }
  return json as T
}

/** Maps auth-service field names to the frontend `User` shape. */
export function normalizeUser(raw: unknown): User {
  if (!raw || typeof raw !== "object") return raw as User
  const u = raw as Record<string, unknown>

  const normalizeRole = (value: unknown): Role => {
    if (typeof value !== "string") return "LEARNER"
    const normalized = value.trim().toUpperCase().replace(/^ROLE_/, "")
    if (normalized === "STUDENT") return "LEARNER"
    if (normalized === "INSTRUCTOR") return "TEACHER"
    if (normalized === "LEARNER" || normalized === "TEACHER" || normalized === "ADMIN") return normalized
    return "LEARNER"
  }

  const roles = u.roles as string[] | undefined
  const roleFromList = roles?.[0]
  const role = normalizeRole(u.role ?? roleFromList)
  const first = typeof u.firstname === "string" ? u.firstname : ""
  const last = typeof u.lastname === "string" ? u.lastname : ""
  const name =
    typeof u.name === "string" && u.name.trim()
      ? u.name
      : [first, last].filter(Boolean).join(" ").trim() || (typeof u.email === "string" ? u.email : "")

  return {
    id: String(u.id ?? ""),
    name,
    email: String(u.email ?? ""),
    role,
    avatarUrl: u.avatarUrl as string | undefined,
    bio: u.bio as string | undefined,
    phone: u.phone as string | undefined,
    emailVerified: u.emailVerified as boolean | undefined,
    phoneVerified: u.phoneVerified as boolean | undefined,
    language: u.language as string | undefined,
    socials: u.socials as User["socials"],
    status: u.status as User["status"],
    createdAt: u.createdAt as string | undefined,
  }
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
    this.name = "ApiError"
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE"
  body?: unknown
  // Optional mock value returned when the backend is unreachable and fallback is on.
  mock?: unknown
  // Query params appended to the URL.
  query?: Record<string, string | number | boolean | undefined>
}

function buildUrl(service: ServiceName, path: string, query?: RequestOptions["query"]) {
  const base = SERVICES[service]
  // base can be absolute (http://localhost:8081) or relative (/backend/auth)
  const cleanPath = path.startsWith("/") ? path : `/${path}`
  const joined = `${base.replace(/\/+$/, "")}${cleanPath}`
  // Resolve relative URLs against the current page origin
  const url = new URL(joined, typeof window !== "undefined" ? window.location.origin : "http://localhost:3000")
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

/**
 * Core request function.
 * - Attaches the JWT as "Authorization: Bearer <token>" when one is stored.
 * - Sends cookies automatically (credentials: "include") for HTTP-only session auth.
 * - Falls back to provided mock data when the service is unreachable (preview mode).
 */
export async function request<T>(service: ServiceName, path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, mock, query } = options
  const url = buildUrl(service, path, query)

  const headers: Record<string, string> = {}
  if (body) headers["Content-Type"] = "application/json"
  // JWT is sent via HttpOnly cookie automatically (credentials: "include").
  // Microservices authenticate via X-User-* headers (JWT validated on auth-service).
  const cachedUser = getStoredUser()
  if (cachedUser?.id) headers["X-User-Id"] = cachedUser.id
  if (cachedUser?.role) headers["X-User-Role"] = cachedUser.role
  if (cachedUser?.name) headers["X-User-Name"] = cachedUser.name
  if (process.env.NEXT_PUBLIC_INTERNAL_SECRET) headers["X-Internal-Secret"] = process.env.NEXT_PUBLIC_INTERNAL_SECRET

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS)

    const res = await fetch(url, {
      method,
      credentials: "include",
      signal: controller.signal,
      headers: Object.keys(headers).length ? headers : undefined,
      body: body ? JSON.stringify(body) : undefined,
    }).finally(() => clearTimeout(timeoutId))

    if (!res.ok) {
      const errorText = await res.text().catch(() => "")
      let errorMessage = `Request failed: ${res.status}`
      if (errorText) {
        try {
          const errorJson = JSON.parse(errorText) as { message?: string }
          errorMessage = errorJson.message || errorMessage
        } catch {
          errorMessage = errorText
        }
      }
      // Auth errors should always surface, never get mocked away.
      if (res.status === 401 || res.status === 403) {
        // Stale/invalid session: clear flag so the user is sent back to login.
        clearAuthFlag()
        throw new ApiError(errorMessage || "Unauthorized", res.status)
      }
      throw new ApiError(errorMessage, res.status)
    }

    if (res.status === 204) return undefined as T
    const text = await res.text()
    if (!text) return undefined as T
    return unwrapPayload<T>(JSON.parse(text))
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === "AbortError"
    const isNetworkError = err instanceof TypeError || isAbort
    if (USE_MOCK_FALLBACK && mock !== undefined) {
      console.log(`[api] Mock fallback for ${method} ${url}${isAbort ? ` (timeout ${API_TIMEOUT_MS}ms)` : ""}`)
      return mock as T
    }
    if (isNetworkError && USE_MOCK_FALLBACK) {
      console.log(`[api] Mock fallback (no mock data) for ${method} ${url}`)
      return undefined as T
    }
    if (err instanceof ApiError) throw err
    throw new ApiError(isAbort ? `Request timeout (${API_TIMEOUT_MS}ms)` : err instanceof Error ? err.message : "Network error", 0)
  }
}
