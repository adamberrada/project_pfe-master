// Base URLs for each Spring Boot microservice.
// Override any of these with NEXT_PUBLIC_* env vars when your backend runs elsewhere.
export const SERVICES = {
  auth: process.env.NEXT_PUBLIC_AUTH_URL ?? "/backend/auth",
  course: process.env.NEXT_PUBLIC_COURSE_URL ?? "/backend/course",
  quiz: process.env.NEXT_PUBLIC_QUIZ_URL ?? "/backend/quiz",
  notification: process.env.NEXT_PUBLIC_NOTIFICATION_URL ?? "/backend/notification",
  analytics: process.env.NEXT_PUBLIC_ANALYTICS_URL ?? "/backend/analytics",
  ai: process.env.NEXT_PUBLIC_AI_URL ?? "/backend/ai",
  platform: process.env.NEXT_PUBLIC_PLATFORM_URL ?? "/backend/platform",
} as const

export type ServiceName = keyof typeof SERVICES

// When true, the UI falls back to mock data if a service is unreachable.
// Useful for previewing the frontend without the backend running.
// Set NEXT_PUBLIC_USE_MOCK=true to re-enable mock fallback.
export const USE_MOCK_FALLBACK = process.env.NEXT_PUBLIC_USE_MOCK === "true"

/** Max wait per HTTP call — avoids hanging when a microservice is down. */
export const API_TIMEOUT_MS = Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "5000")
