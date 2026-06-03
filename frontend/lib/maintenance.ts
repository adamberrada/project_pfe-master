"use client"

// Client-side bridge for the platform "maintenance mode" flag.
// The admin toggles it from /admin/platform. When enabled, learners and
// teachers are locked out (admins keep full access).
//
// Persisted in localStorage so the state survives page reloads in the mock
// preview. When a real backend is connected, the platform config endpoint
// remains the source of truth and this simply mirrors it on the client.

const KEY = "edu_maintenance"
export const MAINTENANCE_EVENT = "edu-maintenance-change"

export function getMaintenance(): boolean {
  if (typeof window === "undefined") return false
  return window.localStorage.getItem(KEY) === "1"
}

export function setMaintenance(on: boolean): void {
  if (typeof window === "undefined") return
  if (on) window.localStorage.setItem(KEY, "1")
  else window.localStorage.removeItem(KEY)
  window.dispatchEvent(new Event(MAINTENANCE_EVENT))
}
