// JWT token store for consuming the Spring Boot backend.
// The token returned by the auth service on login/register is persisted here
// and attached as an "Authorization: Bearer <token>" header on every request.

const TOKEN_KEY = "edu_token"

export function getToken(): string | null {
  if (typeof window === "undefined") return null
  return window.localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null | undefined) {
  if (typeof window === "undefined") return
  if (token) window.localStorage.setItem(TOKEN_KEY, token)
  else window.localStorage.removeItem(TOKEN_KEY)
}

export function clearToken() {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(TOKEN_KEY)
}

/**
 * Extracts a JWT from a backend auth response, accepting the common field
 * names used by Spring Security setups (token / accessToken / jwt / access_token).
 */
export function extractToken(payload: unknown): string | undefined {
  if (!payload || typeof payload !== "object") return undefined
  const p = payload as Record<string, unknown>
  const candidate = p.token ?? p.accessToken ?? p.jwt ?? p.access_token
  return typeof candidate === "string" ? candidate : undefined
}
