// JWT is stored in an HttpOnly cookie set by the backend and sent automatically
// with every request via credentials: "include". This file only manages a UI flag
// so the app knows whether a session exists before the /api/auth/me call completes.

export function clearAuthFlag() {
  if (typeof window === "undefined") return
  localStorage.removeItem("isLoggedIn")
}

export function setAuthFlag() {
  if (typeof window === "undefined") return
  localStorage.setItem("isLoggedIn", "true")
}

export function isLoggedIn() {
  if (typeof window === "undefined") return false
  return localStorage.getItem("isLoggedIn") === "true"
}
