"use client"

/**
 * Lightweight client-side branding store.
 * The admin can set a custom logo (image data URL) and site name; the value is
 * persisted in localStorage and broadcast so the dashboard shell updates live.
 */

const LOGO_KEY = "platform-logo"
const NAME_KEY = "platform-name"
export const BRANDING_EVENT = "platform-branding-change"

export interface Branding {
  logo: string | null
  name: string | null
}

export function getBranding(): Branding {
  if (typeof window === "undefined") return { logo: null, name: null }
  return {
    logo: window.localStorage.getItem(LOGO_KEY),
    name: window.localStorage.getItem(NAME_KEY),
  }
}

export function setBrandingLogo(logo: string | null) {
  if (typeof window === "undefined") return
  if (logo) window.localStorage.setItem(LOGO_KEY, logo)
  else window.localStorage.removeItem(LOGO_KEY)
  window.dispatchEvent(new Event(BRANDING_EVENT))
}

export function setBrandingName(name: string | null) {
  if (typeof window === "undefined") return
  if (name) window.localStorage.setItem(NAME_KEY, name)
  else window.localStorage.removeItem(NAME_KEY)
  window.dispatchEvent(new Event(BRANDING_EVENT))
}
