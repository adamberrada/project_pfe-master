import { getStoredUser, normalizeUser, request } from "./client"
import {
  emptyWeeklyActivity,
  normalizeCategories,
  normalizeCategory,
  normalizeCourse,
  normalizeCourses,
  normalizeLearnerDashboard,
  normalizePlatformSummary,
  normalizeQuiz,
  normalizeQuizzes,
  normalizeSubCategories,
  normalizeSubCategory,
  normalizeTeacherDashboard,
  toCourseRequestBody,
} from "./mappers"
import { clearAuthFlag } from "./token"
import * as mock from "./mock"
const { persistQuizzes } = mock
import type {
  AdminNotification,
  NotificationAudience,
  Category,
  ContactMessage,
  Course,
  CourseAnalytics,
  CourseStatsResponse,
  CourseStudent,
  FaqItem,
  GlobalQuizResults,
  HeatmapDay,
  LearnerDashboard,
  Notification,
  NotificationSettings,
  PagedResponse,
  PlatformConfig,
  PlatformSummary,
  PomodoroSession,
  PomodoroStats,
  Quiz,
  Review,
  QuizRemediation,
  QuizResult,
  Role,
  ScoreHistoryEntry,
  SocialLinks,
  SubCategory,
  TeacherDashboard,
  User,
  UserStatsResponse,
  LearnerOverview,
  DailyActivityPoint,
  QuizAttemptItem,
  StreakInfo,
  XpHistoryPoint,
  AchievementItem,
  CourseSuggestion,
} from "./types"

function normalizeNotification(raw: unknown): Notification {
  const n = raw as Record<string, unknown>
  return {
    id: String(n.id ?? ""),
    title: String(n.title ?? ""),
    message: String(n.message ?? ""),
    read: typeof n.read === "boolean" ? n.read : n.status === "READ",
    type: n.type === "SUCCESS" || n.type === "WARNING" ? n.type : "INFO",
    createdAt: String(n.createdAt ?? new Date().toISOString()),
  }
}

function normalizeNotifications(raw: unknown): Notification[] {
  return Array.isArray(raw) ? raw.map(normalizeNotification) : []
}

function normalizeContactMessage(raw: unknown): ContactMessage {
  const m = raw as Record<string, unknown>
  const status = String(m.status ?? "")
  return {
    id: String(m.id ?? ""),
    name: String(m.senderName ?? ""),
    email: String(m.senderEmail ?? ""),
    subject: String(m.subject ?? ""),
    message: String(m.message ?? ""),
    resolved: status === "RESOLVED",
    createdAt: String(m.createdAt ?? new Date().toISOString()),
  }
}

function normalizeNotificationSettings(raw: unknown): NotificationSettings {
  const settings = raw as Record<string, unknown>
  return {
    emailEnabled: typeof settings.emailEnabled === "boolean" ? settings.emailEnabled : settings.enableEmail !== false,
    pushEnabled: typeof settings.pushEnabled === "boolean" ? settings.pushEnabled : settings.enableInApp !== false,
    courseUpdates: typeof settings.courseUpdates === "boolean" ? settings.courseUpdates : settings.courseUpdates !== false,
    quizReminders: typeof settings.quizReminders === "boolean" ? settings.quizReminders : settings.quizReminders !== false,
  }
}

function toNotificationSettingRequest(data: NotificationSettings) {
  return {
    enableEmail: data.emailEnabled,
    enableInApp: data.pushEnabled,
    courseUpdates: data.courseUpdates,
    quizReminders: data.quizReminders,
    channelType: "SYSTEM",
  }
}

export * from "./types"
export { ApiError, normalizeUser, request } from "./client"
export { isLoggedIn, setAuthFlag, clearAuthFlag } from "./token"

/**
 * Auth responses may wrap the user in a `{ user: ... }` envelope or return
 * the user fields at the top level. This normalizes both.
 * The JWT is set as an HttpOnly cookie by the backend, so we don't manage it here.
 */
function consumeAuthResponse(payload: User | (Partial<User> & { user?: User })): User {
  const nested = (payload as { user?: User }).user
  return normalizeUser(nested ?? payload)
}

/* ============================ AUTH SERVICE (8081) ============================ */
export const authApi = {
  register: async (data: { name: string; email: string; password: string; role: Role }) => {
    const res = await request<User>("auth", "/api/auth/register", { method: "POST", body: data, mock: undefined })
    return consumeAuthResponse(res)
  },
  login: async (data: { email: string; password: string; role?: Role }) => {
    const res = await request<User>("auth", "/api/auth/login", {
      method: "POST",
      body: data,
      mock: undefined,
    })
    return consumeAuthResponse(res)
  },
  logout: async () => {
    try {
      await request<void>("auth", "/api/auth/logout", { method: "POST", mock: undefined })
    } finally {
      clearAuthFlag()
    }
  },
  me: async () => normalizeUser(await request<User>("auth", "/api/auth/me", { mock: undefined })),
  health: () => request<{ status: string }>("auth", "/api/auth/health", { mock: { status: "UP" } }),
}

/* ============================ USER / PROFILE SERVICE (8081) ============================ */
function normalizeUserResponse(raw: unknown): User {
  return normalizeUser(raw)
}

export const userApi = {
  updateProfile: (data: { name: string; email: string; bio?: string; avatarUrl?: string; phone?: string }) =>
    request<unknown>("auth", "/api/users/me", { method: "PUT", body: data, mock: undefined })
      .then(normalizeUserResponse),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    request<void>("auth", "/api/users/me/password", { method: "PUT", body: data, mock: undefined }),
  requestEmailVerification: () =>
    request<void>("auth", "/api/users/me/email/verification", { method: "POST", mock: undefined }),
  verifyEmail: (code: string) =>
    request<unknown>("auth", "/api/users/me/email/verification/confirm", {
      method: "POST",
      body: { code },
      mock: undefined,
    }).then(normalizeUserResponse),
  requestPhoneVerification: (phone: string) =>
    request<void>("auth", "/api/users/me/phone/verification", { method: "POST", body: { phone }, mock: undefined }),
  verifyPhone: (code: string) =>
    request<unknown>("auth", "/api/users/me/phone/verification/confirm", {
      method: "POST",
      body: { code },
      mock: undefined,
    }).then(normalizeUserResponse),
  setLanguage: (language: string) =>
    request<unknown>("auth", "/api/users/me/language", { method: "PUT", body: { language }, mock: undefined })
      .then(normalizeUserResponse),
  updateSocials: (socials: SocialLinks) =>
    request<unknown>("auth", "/api/users/me/socials", { method: "PUT", body: socials, mock: undefined })
      .then(normalizeUserResponse),
  deleteAccount: () => request<void>("auth", "/api/users/me", { method: "DELETE", mock: undefined }),
}

/* ============================ ADMIN USER MANAGEMENT (8081) ============================ */
// Endpoints follow the same /api/admin convention as the course/quiz services.
// Mock fallbacks mutate an in-memory list so the preview reflects each action.
export const adminUserApi = {
  list: (page = 0) => request<PagedResponse<User>>("auth", `/api/admin/users?page=${page}&size=12`, { mock: { content: mock.mockAdminUsers, totalPages: 1, totalElements: mock.mockAdminUsers.length, size: 12, number: 0, first: true, last: true, empty: mock.mockAdminUsers.length === 0 } }),
  create: (data: { name: string; email: string; role: Role; password?: string }) => {
    const created: User = {
      id: `u${Date.now()}`,
      name: data.name,
      email: data.email,
      role: data.role,
      status: data.role === "TEACHER" ? "PENDING" : "ACTIVE",
      createdAt: new Date().toISOString().slice(0, 10),
    }
    mock.mockAdminUsers.unshift(created)
    return request<User>("auth", "/api/admin/users", { method: "POST", body: data, mock: created })
  },
  update: (id: string, data: Partial<Pick<User, "name" | "email" | "role" | "status">>) => {
    const target = mock.mockAdminUsers.find((u) => u.id === id)
    if (target) Object.assign(target, data)
    return request<User>("auth", `/api/admin/users/${id}`, { method: "PUT", body: data, mock: target ?? ({ id, ...data } as User) })
  },
  remove: (id: string) => {
    const i = mock.mockAdminUsers.findIndex((u) => u.id === id)
    if (i >= 0) mock.mockAdminUsers.splice(i, 1)
    return request<void>("auth", `/api/admin/users/${id}`, { method: "DELETE", mock: undefined })
  },
  // Valider compte enseignant: flips a PENDING teacher to ACTIVE.
  validateTeacher: (id: string) => {
    const target = mock.mockAdminUsers.find((u) => u.id === id)
    if (target) target.status = "ACTIVE"
    return request<void>("auth", `/api/admin/users/${id}/validate`, { method: "POST", mock: undefined })
  },
  stats: () =>
    request<UserStatsResponse>("auth", "/api/admin/users/stats", { mock: mock.mockUserStats }),
}

/* ============================ COURSE SERVICE (8082) ============================ */
export const courseApi = {
  // File uploads
  uploadThumbnail: async (file: File, scope: "teacher" | "admin" = "teacher") => {
    const formData = new FormData()
    formData.append("file", file)
    const user = getStoredUser()
    const headers: Record<string, string> = {}
    if (user?.id) headers["X-User-Id"] = user.id
    if (user?.role) headers["X-User-Role"] = user.role
    const base = scope === "admin" ? "/backend/course/api/admin" : "/backend/course/api/teacher/courses"
    const res = await fetch(`${base}/upload/thumbnail`, {
      method: "POST",
      headers,
      body: formData,
    })
    if (!res.ok) throw new Error("Upload failed")
    const json = await res.json()
    return json.data?.url as string
  },
  uploadVideo: async (file: File, scope: "teacher" | "admin" = "teacher") => {
    const formData = new FormData()
    formData.append("file", file)
    const user = getStoredUser()
    const headers: Record<string, string> = {}
    if (user?.id) headers["X-User-Id"] = user.id
    if (user?.role) headers["X-User-Role"] = user.role
    const base = scope === "admin" ? "/backend/course/api/admin" : "/backend/course/api/teacher/courses"
    const res = await fetch(`${base}/upload/video`, {
      method: "POST",
      headers,
      body: formData,
    })
    if (!res.ok) throw new Error("Upload failed")
    const json = await res.json()
    return json.data?.url as string
  },
  uploadPdf: async (file: File, scope: "teacher" | "admin" = "teacher") => {
    const formData = new FormData()
    formData.append("file", file)
    const user = getStoredUser()
    const headers: Record<string, string> = {}
    if (user?.id) headers["X-User-Id"] = user.id
    if (user?.role) headers["X-User-Role"] = user.role
    const base = scope === "admin" ? "/backend/course/api/admin" : "/backend/course/api/teacher/courses"
    const res = await fetch(`${base}/upload/pdf`, {
      method: "POST",
      headers,
      body: formData,
    })
    if (!res.ok) throw new Error("Upload failed")
    const json = await res.json()
    return json.data?.url as string
  },

  // Public
  listPublicCourses: async (page = 0) =>
    request<PagedResponse<Course>>("course", `/api/public/courses?page=${page}&size=12`, { mock: { content: mock.mockCourses.filter((c) => c.status === "PUBLISHED"), totalPages: 1, totalElements: 0, size: 12, number: 0, first: true, last: true, empty: false } }).then((r) => ({ ...r, content: normalizeCourses(r.content) })),
  searchPublicCourses: async (params?: {
    keyword?: string
    tag?: string
    categoryId?: string
    subCategoryId?: string
    level?: string
    minPrice?: number
    maxPrice?: number
    sortBy?: string
    page?: number
  }) => {
    const search = new URLSearchParams()
    if (params?.keyword) search.set("keyword", params.keyword)
    if (params?.tag) search.set("tag", params.tag)
    if (params?.categoryId) search.set("categoryId", params.categoryId)
    if (params?.subCategoryId) search.set("subCategoryId", params.subCategoryId)
    if (params?.level) search.set("level", params.level)
    if (params?.minPrice != null) search.set("minPrice", String(params.minPrice))
    if (params?.maxPrice != null) search.set("maxPrice", String(params.maxPrice))
    if (params?.sortBy) search.set("sortBy", params.sortBy)
    search.set("page", String(params?.page ?? 0))
    search.set("size", "12")
    const qs = search.toString()
    return request<PagedResponse<Course>>("course", `/api/public/courses${qs ? `?${qs}` : ""}`, {
      mock: { content: mock.mockCourses.filter((c) => c.status === "PUBLISHED"), totalPages: 1, totalElements: 0, size: 12, number: 0, first: true, last: true, empty: false },
    }).then((r) => ({ ...r, content: normalizeCourses(r.content) }))
  },
  getRecommendedCourses: async () =>
    normalizeCourses(await request<Course[]>("course", "/api/public/courses/recommended", { mock: mock.mockCourses.filter((c) => c.status === "PUBLISHED").slice(0, 6) })),
  searchCourses: (q: string) => request<Course[]>("course", `/api/public/courses/search?q=${encodeURIComponent(q)}`, { mock: [] }),
  searchSuggestions: async (q: string) =>
    request<string[]>("course", `/api/public/courses/suggestions?q=${encodeURIComponent(q)}`, { mock: [] }),
  getCourseReviews: async (courseId: string) =>
    request<Review[]>("course", `/api/public/courses/${courseId}/reviews`, { mock: [] }),
  getCourseProgress: async (courseId: string) =>
    request<{ progress: number; canReview: boolean }>("course", `/api/public/courses/${courseId}/progress`, { mock: { progress: 0, canReview: false } }),
  getPublicCourse: async (id: string) =>
    normalizeCourse(await request<Course>("course", `/api/public/courses/${id}`, { mock: mock.mockCourses.find((c) => c.id === id)! })),
  getTeacherCourse: async (id: string) =>
    normalizeCourse(await request<Course>("course", `/api/teacher/courses/${id}`, { mock: mock.mockCourses.find((c) => c.id === id)! })),
  /** Outline for editing — uses teacher/admin endpoints so draft courses work. */
  getCourseOutline: async (id: string, scope: "public" | "teacher" | "admin" = "public") => {
    if (scope === "admin") {
      const course = normalizeCourse(
        await request<Course>("course", `/api/admin/courses/${id}`, { mock: mock.mockCourses.find((c) => c.id === id)! }),
      )
      return course.chapters ?? []
    }
    if (scope === "teacher") {
      const course = await courseApi.getTeacherCourse(id)
      return course.chapters ?? []
    }
    const raw = await request<unknown>("course", `/api/public/courses/${id}/outline`, {
      mock: mock.mockCourses.find((c) => c.id === id) ?? {},
    })
    return normalizeCourse(raw).chapters ?? []
  },
  listCategories: async () =>
    normalizeCategories(await request<Category[]>("course", "/api/public/categories", { mock: mock.mockCategories })),
  listSubCategories: async () =>
    normalizeSubCategories(await request<SubCategory[]>("course", "/api/public/sub-categories", { mock: mock.mockSubCategories })),

  // Learner
  listEnrolledCourses: async (page = 0) => {
    return request<PagedResponse<Course>>("course", `/api/learner/courses?page=${page}&size=12`, { mock: { content: mock.mockCourses.filter((c) => c.enrolled), totalPages: 1, totalElements: 0, size: 12, number: 0, first: true, last: true, empty: false } }).then((r) => ({
      ...r,
      content: normalizeCourses(r.content).map((c) => ({ ...c, enrolled: true })),
    }))
  },
  enroll: (courseId: string) => {
    const c = mock.mockCourses.find((x) => x.id === courseId)
    if (c && c.status === "PUBLISHED") {
      c.enrolled = true
      if (typeof c.progress !== "number") c.progress = 0
      c.studentsCount += 1
    }
    return request<void>("course", `/api/learner/courses/${courseId}/enrollment`, { method: "POST", mock: undefined })
  },
  unenroll: (courseId: string) => {
    const c = mock.mockCourses.find((x) => x.id === courseId)
    if (c) {
      c.enrolled = false
      c.studentsCount = Math.max(0, c.studentsCount - 1)
    }
    return request<void>("course", `/api/learner/courses/${courseId}/enrollment`, { method: "DELETE", mock: undefined })
  },
  completeLesson: (lessonId: string) => request<void>("course", `/api/learner/lessons/${lessonId}/complete`, { method: "POST", mock: undefined }),
  getLessonProgress: async (courseId: string) =>
    request<{ lessonId: string; completed: boolean; completedAt: string | null }[]>("course", `/api/learner/courses/${courseId}/lessons/progress`, { mock: [] }),
  favorite: (courseId: string) => {
    const c = mock.mockCourses.find((x) => x.id === courseId)
    if (c) c.favorite = !c.favorite
    return request<void>("course", `/api/learner/courses/${courseId}/favorites`, { method: "POST", mock: undefined })
  },
  review: (courseId: string, data: { rating: number; comment: string }) =>
    request<void>("course", `/api/learner/courses/${courseId}/reviews`, { method: "POST", body: data, mock: undefined }),
  updateReview: (courseId: string, reviewId: string, data: { rating: number; comment: string }) =>
    request<void>("course", `/api/learner/courses/${courseId}/reviews/${reviewId}`, { method: "PUT", body: data, mock: undefined }),
  deleteReview: (courseId: string, reviewId: string) =>
    request<void>("course", `/api/learner/courses/${courseId}/reviews/${reviewId}`, { method: "DELETE", mock: undefined }),
  getReviewAverage: (courseId: string) =>
    request<number>("course", `/api/public/courses/${courseId}/reviews/average`, { mock: 0 }),
  downloadCertificate: async (courseId: string) => {
    const user = getStoredUser()
    const headers: Record<string, string> = {}
    if (user?.id) headers["X-User-Id"] = user.id
    if (user?.role) headers["X-User-Role"] = user.role
    if (user?.name) headers["X-User-Name"] = user.name
    const res = await fetch(`/backend/course/api/learner/courses/${courseId}/certificate`, { headers })
    if (!res.ok) throw new Error("Certificate not available")
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `certificate-${courseId}.pdf`
    a.click()
    URL.revokeObjectURL(url)
  },

  // Teacher
  createCourse: async (data: Partial<Course>) => {
    const stored = getStoredUser()
    const teacherId = stored?.id ?? data.teacherId ?? ""
    const teacherName = stored?.name ?? data.teacher ?? "Enseignant"
    const created: Course = {
      id: `course${Date.now()}`,
      title: data.title ?? "Nouveau cours",
      description: data.description ?? "",
      teacher: teacherName,
      teacherId,
      categoryId: data.categoryId,
      subCategoryId: data.subCategoryId,
      tags: data.tags ?? [],
      level: data.level ?? "BEGINNER",
      status: "DRAFT",
      price: 0,
      rating: 0,
      studentsCount: 0,
      lessonsCount: 0,
      durationHours: data.durationHours ?? 0,
      thumbnailUrl: data.thumbnailUrl,
      category: mock.mockCategories.find((c) => c.id === data.categoryId)?.name ?? "",
      enrolled: false,
      favorite: false,
      progress: 0,
      chapters: [],
      reviews: [],
    }
    mock.mockCourses.unshift(created)
    const result = await request<Course>("course", "/api/teacher/courses", {
      method: "POST",
      body: toCourseRequestBody(data),
      mock: created,
    })
    return normalizeCourse(result)
  },
  listTeacherCourses: async (page = 0) => {
    const stored = getStoredUser()
    const teacherId = stored?.id ?? ""
    let filtered = mock.mockCourses.filter((c) => c.teacherId === teacherId)

    // Fallback for mock users: try matching by teacher name
    if (filtered.length === 0 && stored?.name) {
      filtered = mock.mockCourses.filter((c) => c.teacher === stored.name)
    }

    return request<PagedResponse<Course>>("course", `/api/teacher/courses?page=${page}&size=12`, { mock: { content: filtered, totalPages: 1, totalElements: filtered.length, size: 12, number: 0, first: true, last: true, empty: filtered.length === 0 } }).then((r) => ({ ...r, content: normalizeCourses(r.content) }))
  },
  updateCourse: async (courseId: string, data: Partial<Course>) => {
    const target = mock.mockCourses.find((c) => c.id === courseId)
    if (target) Object.assign(target, data)
    return normalizeCourse(
      await request<Course>("course", `/api/teacher/courses/${courseId}`, {
        method: "PUT",
        body: toCourseRequestBody(data),
        mock: target ?? ({ id: courseId, ...data } as Course),
      }),
    )
  },
  deleteCourse: (courseId: string) => {
    const i = mock.mockCourses.findIndex((c) => c.id === courseId)
    if (i >= 0) mock.mockCourses.splice(i, 1)
    return request<void>("course", `/api/teacher/courses/${courseId}`, { method: "DELETE", mock: undefined })
  },
  submitCourse: (courseId: string) => {
    const target = mock.mockCourses.find((c) => c.id === courseId)
    if (target) target.status = "SUBMITTED"
    return request<void>("course", `/api/teacher/courses/${courseId}/submit`, { method: "POST", mock: undefined })
  },
  archiveCourse: (courseId: string) => {
    const target = mock.mockCourses.find((c) => c.id === courseId)
    if (target) target.status = "ARCHIVED"
    return request<void>("course", `/api/teacher/courses/${courseId}/archive`, { method: "POST", mock: undefined })
  },
  createChapter: (courseId: string, data: { title: string }) =>
    request<void>("course", `/api/teacher/courses/${courseId}/chapters`, { method: "POST", body: { ...data, orderIndex: 0 }, mock: undefined }),
  updateChapter: (courseId: string, chapterId: string, data: { title: string }) =>
    request<void>("course", `/api/teacher/courses/${courseId}/chapters/${chapterId}`, { method: "PUT", body: { ...data, orderIndex: 0 }, mock: undefined }),
  deleteChapter: (courseId: string, chapterId: string) =>
    request<void>("course", `/api/teacher/courses/${courseId}/chapters/${chapterId}`, { method: "DELETE", mock: undefined }),
  createLesson: (courseId: string, chapterId: string, data: { title: string; durationMin: number; type?: string; url?: string; content?: string }) =>
    request<void>("course", `/api/teacher/courses/${courseId}/chapters/${chapterId}/lessons`, {
      method: "POST",
      body: {
        title: data.title,
        type: data.type === "PDF" ? "EXTERNAL_LINK" : (data.type ?? "TEXT"),
        videoUrl: data.type === "VIDEO" ? data.url : undefined,
        externalUrl: data.type === "PDF" ? data.url : undefined,
        textContent: data.type === "TEXT" ? data.content : undefined,
        orderIndex: 0,
      },
      mock: undefined,
    }),
  updateLesson: (courseId: string, chapterId: string, lessonId: string, data: Partial<{ title: string; durationMin: number; type: string; url: string; content: string }>) =>
    request<void>("course", `/api/teacher/courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}`, {
      method: "PUT",
      body: {
        title: data.title,
        type: data.type === "PDF" ? "EXTERNAL_LINK" : data.type,
        videoUrl: data.type === "VIDEO" ? data.url : undefined,
        externalUrl: data.type === "PDF" ? data.url : undefined,
        textContent: data.type === "TEXT" ? data.content : undefined,
        orderIndex: 0,
      },
      mock: undefined,
    }),
  deleteLesson: (courseId: string, chapterId: string, lessonId: string) =>
    request<void>("course", `/api/teacher/courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}`, { method: "DELETE", mock: undefined }),
  reorderLessons: (courseId: string, chapterId: string, order: string[]) =>
    request<void>("course", `/api/teacher/courses/${courseId}/chapters/${chapterId}/lessons/order`, {
      method: "PUT",
      body: { lessons: order.map((lessonId, orderIndex) => ({ lessonId, orderIndex })) },
      mock: undefined,
    }),

  // Admin
  listAdminCourses: async (page = 0, keyword?: string, tag?: string) => {
    const params = new URLSearchParams()
    params.set("page", String(page))
    params.set("size", "12")
    if (keyword) params.set("keyword", keyword)
    if (tag) params.set("tag", tag)
    return request<PagedResponse<Course>>("course", `/api/admin/courses?${params}`, { mock: { content: mock.mockCourses, totalPages: 1, totalElements: mock.mockCourses.length, size: 12, number: 0, first: true, last: true, empty: mock.mockCourses.length === 0 } }).then((r) => ({ ...r, content: normalizeCourses(r.content) }))
  },
  adminCreateChapter: (courseId: string, data: { title: string }) =>
    request<void>("course", `/api/admin/courses/${courseId}/chapters`, { method: "POST", body: { ...data, orderIndex: 0 }, mock: undefined }),
  adminUpdateChapter: (courseId: string, chapterId: string, data: { title: string }) =>
    request<void>("course", `/api/admin/courses/${courseId}/chapters/${chapterId}`, { method: "PUT", body: { ...data, orderIndex: 0 }, mock: undefined }),
  adminDeleteChapter: (courseId: string, chapterId: string) =>
    request<void>("course", `/api/admin/courses/${courseId}/chapters/${chapterId}`, { method: "DELETE", mock: undefined }),
  adminCreateLesson: (courseId: string, chapterId: string, data: { title: string; durationMin: number; type?: string; url?: string; content?: string }) =>
    request<void>("course", `/api/admin/courses/${courseId}/chapters/${chapterId}/lessons`, {
      method: "POST",
      body: {
        title: data.title,
        type: data.type === "PDF" ? "EXTERNAL_LINK" : (data.type ?? "TEXT"),
        videoUrl: data.type === "VIDEO" ? data.url : undefined,
        externalUrl: data.type === "PDF" ? data.url : undefined,
        textContent: data.type === "TEXT" ? data.content : undefined,
        orderIndex: 0,
      },
      mock: undefined,
    }),
  adminUpdateLesson: (courseId: string, chapterId: string, lessonId: string, data: Partial<{ title: string; durationMin: number; type: string; url: string; content: string }>) =>
    request<void>("course", `/api/admin/courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}`, {
      method: "PUT",
      body: {
        title: data.title,
        type: data.type === "PDF" ? "EXTERNAL_LINK" : data.type,
        videoUrl: data.type === "VIDEO" ? data.url : undefined,
        externalUrl: data.type === "PDF" ? data.url : undefined,
        textContent: data.type === "TEXT" ? data.content : undefined,
        orderIndex: 0,
      },
      mock: undefined,
    }),
  adminDeleteLesson: (courseId: string, chapterId: string, lessonId: string) =>
    request<void>("course", `/api/admin/courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}`, { method: "DELETE", mock: undefined }),
  adminReorderLessons: (courseId: string, chapterId: string, order: string[]) =>
    request<void>("course", `/api/admin/courses/${courseId}/chapters/${chapterId}/lessons/order`, {
      method: "PUT",
      body: { lessons: order.map((lessonId, orderIndex) => ({ lessonId, orderIndex })) },
      mock: undefined,
    }),
  getAdminCourse: async (courseId: string) =>
    normalizeCourse(await request<Course>("course", `/api/admin/courses/${courseId}`, { mock: mock.mockCourses.find((c) => c.id === courseId)! })),
  approveCourse: (courseId: string) => {
    const target = mock.mockCourses.find((c) => c.id === courseId)
    if (target) target.status = "PUBLISHED"
    return request<void>("course", `/api/admin/courses/${courseId}/approve`, { method: "POST", mock: undefined })
  },
  rejectCourse: (courseId: string, reason?: string) => {
    const target = mock.mockCourses.find((c) => c.id === courseId)
    if (target) target.status = "DRAFT"
    return request<void>("course", `/api/admin/courses/${courseId}/reject`, { method: "POST", body: { reason }, mock: undefined })
  },
  adminDeleteCourse: (courseId: string) => {
    const i = mock.mockCourses.findIndex((c) => c.id === courseId)
    if (i >= 0) mock.mockCourses.splice(i, 1)
    return request<void>("course", `/api/admin/courses/${courseId}`, { method: "DELETE", mock: undefined })
  },
  adminCreateCourse: async (data: Partial<Course>) => {
    const created: Course = {
      id: `course${Date.now()}`,
      title: data.title ?? "Nouveau cours",
      description: data.description ?? "",
      teacher: data.teacher ?? "Admin",
      teacherId: data.teacherId,
      categoryId: data.categoryId,
      category: mock.mockCategories.find((c) => c.id === data.categoryId)?.name ?? "",
      subCategoryId: data.subCategoryId,
      tags: data.tags ?? [],
      level: data.level ?? "BEGINNER",
      status: data.status ?? "DRAFT",
      price: data.price ?? 0,
      rating: 0,
      studentsCount: 0,
      lessonsCount: 0,
      durationHours: data.durationHours ?? 0,
    }
    mock.mockCourses.unshift(created)
    return normalizeCourse(
      await request<Course>("course", "/api/admin/courses", {
        method: "POST",
        body: toCourseRequestBody(data),
        mock: created,
      }),
    )
  },
  adminUpdateCourse: async (courseId: string, data: Partial<Course>) => {
    const target = mock.mockCourses.find((c) => c.id === courseId)
    if (target) {
      Object.assign(target, data)
      if (data.categoryId) {
        target.category = mock.mockCategories.find((c) => c.id === data.categoryId)?.name ?? ""
      }
    }
    return normalizeCourse(
      await request<Course>("course", `/api/admin/courses/${courseId}`, {
        method: "PUT",
        body: toCourseRequestBody(data),
        mock: target ?? ({ id: courseId, ...data } as Course),
      }),
    )
  },
  createCategory: async (data: { name: string; description?: string }) =>
    normalizeCategory(await request<Category>("course", "/api/admin/categories", { method: "POST", body: data, mock: { id: `c${Date.now()}`, ...data } })),
  updateCategory: async (id: string, data: { name: string; description?: string }) =>
    normalizeCategory(await request<Category>("course", `/api/admin/categories/${id}`, { method: "PUT", body: data, mock: { id, ...data } })),
  deleteCategory: (id: string) => request<void>("course", `/api/admin/categories/${id}`, { method: "DELETE", mock: undefined }),
  listAdminCategories: async () =>
    normalizeCategories(await request<Category[]>("course", "/api/admin/categories", { mock: mock.mockCategories })),
  createSubCategory: async (data: { name: string; categoryId: string }) =>
    normalizeSubCategory(await request<SubCategory>("course", "/api/admin/sub-categories", { method: "POST", body: data, mock: { id: `s${Date.now()}`, ...data } })),
  updateSubCategory: async (id: string, data: { name: string; categoryId: string }) =>
    normalizeSubCategory(await request<SubCategory>("course", `/api/admin/sub-categories/${id}`, { method: "PUT", body: data, mock: { id, ...data } })),
  deleteSubCategory: (id: string) => request<void>("course", `/api/admin/sub-categories/${id}`, { method: "DELETE", mock: undefined }),
  listAdminSubCategories: async () =>
    normalizeSubCategories(await request<SubCategory[]>("course", "/api/admin/sub-categories", { mock: mock.mockSubCategories })),
  getCourseStats: () =>
    request<CourseStatsResponse>("course", "/api/admin/courses/stats", { mock: mock.mockCourseStats }),
}

/* ============================ QUIZ SERVICE (8083) ============================ */
export const quizApi = {
  // Learner
  getChapterQuizzes: async (chapterId: string) => {
    try {
      const quiz = normalizeQuiz(await request<Quiz>("quiz", `/api/learner/quizzes/chapter/${chapterId}`, { mock: mock.mockQuizzes.find((q) => q.chapterId === chapterId) }))
      if (!quiz.id) return null
      return quiz
    } catch {
      return null
    }
  },
  getTeacherChapterQuizzes: async (chapterId: string, courseId?: string) => {
    try {
      const query = courseId ? { courseId } : undefined
      const quiz = normalizeQuiz(await request<Quiz>("quiz", `/api/teacher/quizzes/chapter/${chapterId}`, { mock: mock.mockQuizzes.find((q) => q.chapterId === chapterId), query }))
      if (!quiz.id) return null
      return quiz
    } catch {
      return null
    }
  },
  getAdminChapterQuizzes: async (chapterId: string, courseId?: string) => {
    try {
      const query = courseId ? { courseId } : undefined
      return normalizeQuizzes(await request<Quiz[]>("quiz", `/api/admin/quizzes/chapter/${chapterId}`, { mock: mock.mockQuizzes.filter((q) => q.chapterId === chapterId), query }))
    } catch {
      return []
    }
  },
  submitQuiz: (quizId: string, answers: Record<string, string>, quiz: Quiz) => {
    const body = {
      answers: Object.entries(answers).map(([questionId, optionId]) => ({
        questionId,
        optionId,
      })),
    }
    return request<QuizResult>("quiz", `/api/learner/quizzes/${quizId}/submit`, {
      method: "POST",
      body,
      mock: mock.mockQuizResult,
    })
  },
  getQuizResults: (quizId: string) =>
    request<QuizResult[]>("quiz", `/api/learner/quizzes/${quizId}/results`, { mock: [mock.mockQuizResult] }),
  getRemediation: (quizId: string) =>
    request<QuizRemediation[]>("quiz", `/api/learner/quizzes/${quizId}/remediation`, {
      mock: [{
        id: "rem1",
        learnerId: "u1",
        quizId,
        detectedDifficulties: "Questions echouees: ...",
        recommendedLessons: ["Revoir le chapitre 'Service Discovery'", "Refaire l'exercice sur Eureka"],
        createdAt: new Date().toISOString(),
      }],
    }),

  removeQuestion: async (quizId: string, questionId: string) => {
    const target = mock.mockQuizzes.find((q) => q.id === quizId)
    if (target) target.questions = target.questions.filter((q) => q.id !== questionId)
    await request<void>("quiz", `/api/teacher/quizzes/${quizId}/questions/${questionId}`, { method: "DELETE" })
  },
  adminRemoveQuestion: async (quizId: string, questionId: string) => {
    const target = mock.mockQuizzes.find((q) => q.id === quizId)
    if (target) target.questions = target.questions.filter((q) => q.id !== questionId)
    await request<void>("quiz", `/api/admin/quizzes/${quizId}/questions/${questionId}`, { method: "DELETE" })
  },

  // Teacher
  createQuiz: (data: Partial<Quiz>) => {
    const newQuiz: Quiz = { ...mock.mockQuizzes[0], ...data, id: `quiz${Date.now()}`, status: "DRAFT", questions: [] }
    mock.mockQuizzes.push(newQuiz)
    return request<Quiz>("quiz", "/api/teacher/quizzes", {
      method: "POST",
      body: {
        courseId: data.courseId,
        chapterId: data.chapterId,
        title: data.title,
        timeLimitInMinutes: data.durationMin ?? 15,
        passingScore: data.totalPoints ? Math.floor(data.totalPoints * 0.6) : 10,
      },
      mock: newQuiz,
    }).then(normalizeQuiz)
  },
  updateQuiz: (quizId: string, data: Partial<Quiz>) => {
    const target = mock.mockQuizzes.find((q) => q.id === quizId)
    if (target) Object.assign(target, data)
    return request<Quiz>("quiz", `/api/teacher/quizzes/${quizId}`, {
      method: "PUT",
      body: { title: data.title, description: data.title },
      mock: target ?? { ...mock.mockQuizzes[0], ...data, id: quizId },
    }).then(normalizeQuiz)
  },
  deleteQuiz: async (quizId: string) => {
    const i = mock.mockQuizzes.findIndex((q) => q.id === quizId)
    if (i >= 0) mock.mockQuizzes.splice(i, 1)
    try {
      await request<void>("quiz", `/api/teacher/quizzes/${quizId}`, { method: "DELETE", mock: undefined })
    } catch {
      // mock already updated
    }
  },
  setChrono: async (quizId: string, durationMin: number) => {
    const target = mock.mockQuizzes.find((q) => q.id === quizId)
    if (target) target.durationMin = durationMin
    try {
      await request<void>("quiz", `/api/teacher/quizzes/${quizId}/chrono`, { method: "POST", body: { timeLimitInMinutes: durationMin }, mock: undefined })
    } catch {
      // mock already updated
    }
  },
  setBareme: async (quizId: string, passingScore: number) => {
    const target = mock.mockQuizzes.find((q) => q.id === quizId)
    if (target) target.totalPoints = passingScore
    try {
      await request<void>("quiz", `/api/teacher/quizzes/${quizId}/bareme`, { method: "POST", body: { passingScore }, mock: undefined })
    } catch {
      // mock already updated
    }
  },
  addQuestions: async (quizId: string, questions: Quiz["questions"]) => {
    const responses = await Promise.all(
      questions.map((q) =>
        request<unknown>("quiz", `/api/teacher/quizzes/${quizId}/questions`, {
          method: "POST",
          body: {
            text: q.text,
            points: q.points ?? 1,
            orderIndex: 0,
            options: (q.options ?? []).map((opt, oi) => ({
              text: typeof opt === "string" ? opt : opt.text,
              correct: oi === (q.correctIndex ?? 0),
            })),
          },
        }),
      ),
    )
    const saved: Quiz["questions"] = responses.map((r) => {
      const rsp = r as { id: string; text: string; points: number; options: { id: string; text: string; correct: boolean }[] }
      return {
        id: rsp.id,
        text: rsp.text,
        points: rsp.points,
        options: (rsp.options ?? []).map((o) => ({ id: o.id, text: o.text })),
        correctIndex: (rsp.options ?? []).findIndex((o) => o.correct),
      }
    })
    const target = mock.mockQuizzes.find((q) => q.id === quizId)
    if (target) target.questions.push(...saved)
    return saved
  },
  aiGenerate: (quizId: string, data: { topic: string; count: number; difficulty?: string }) =>
    request<Quiz>("quiz", `/api/teacher/quizzes/${quizId}/ai-generate`, {
      method: "POST",
      body: { courseContext: data.topic, questionCount: data.count, difficulty: data.difficulty ?? "MOYEN" },
      mock: mock.mockQuizzes[0],
    }).then(normalizeQuiz),
  getCourseAnalytics: (courseId: string) =>
    request<CourseAnalytics>("quiz", `/api/teacher/quizzes/course/${courseId}/analytics`, {
      mock: { courseId, quizCount: 3, submissionCount: 340, averageScore: 72, passRate: 68, difficultQuestions: [] },
    }),

  // Admin
  getGlobalResults: () =>
    request<GlobalQuizResults>("quiz", "/api/admin/quizzes/global-results", {
      mock: { quizCount: 10, submissionCount: 5400, averageScore: 70, passRate: 68 },
    }),
  validateQuiz: async (quizId: string) => {
    try {
      await request<void>("quiz", `/api/admin/quizzes/${quizId}/validate`, { method: "POST", mock: undefined })
    } catch {
      // ignore backend errors
    }
  },
  deleteInappropriate: async (quizId: string) => {
    try {
      await request<void>("quiz", `/api/admin/quizzes/${quizId}/inappropriate`, { method: "DELETE", mock: undefined })
    } catch {
      // ignore backend errors
    }
  },
  adminCreateQuiz: (data: Partial<Quiz>) => {
    const newQuiz: Quiz = { ...mock.mockQuizzes[0], ...data, id: `quiz${Date.now()}`, status: "DRAFT", questions: [] }
    mock.mockQuizzes.unshift(newQuiz)
    return request<Quiz>("quiz", "/api/admin/quizzes", {
      method: "POST",
      body: {
        courseId: data.courseId,
        chapterId: data.chapterId,
        title: data.title,
        timeLimitInMinutes: data.durationMin ?? 15,
        passingScore: data.totalPoints ? Math.floor(data.totalPoints * 0.6) : 10,
      },
      mock: newQuiz,
    }).then(normalizeQuiz)
  },
  adminUpdateQuiz: (quizId: string, data: Partial<Quiz>) => {
    const target = mock.mockQuizzes.find((q) => q.id === quizId)
    if (target) Object.assign(target, data)
    return request<Quiz>("quiz", `/api/admin/quizzes/${quizId}`, {
      method: "PUT",
      body: { title: data.title, description: data.title },
      mock: target ?? { ...mock.mockQuizzes[0], ...data, id: quizId },
    }).then(normalizeQuiz)
  },
  adminDeleteQuiz: async (quizId: string) => {
    const i = mock.mockQuizzes.findIndex((q) => q.id === quizId)
    if (i >= 0) mock.mockQuizzes.splice(i, 1)
    try {
      await request<void>("quiz", `/api/admin/quizzes/${quizId}`, { method: "DELETE", mock: undefined })
    } catch {
      // mock already updated
    }
  },
  adminSetChrono: async (quizId: string, durationMin: number) => {
    const target = mock.mockQuizzes.find((q) => q.id === quizId)
    if (target) target.durationMin = durationMin
    try {
      await request<void>("quiz", `/api/admin/quizzes/${quizId}/chrono`, { method: "POST", body: { timeLimitInMinutes: durationMin }, mock: undefined })
    } catch {
      // mock already updated
    }
  },
  adminSetBareme: async (quizId: string, passingScore: number) => {
    const target = mock.mockQuizzes.find((q) => q.id === quizId)
    if (target) target.totalPoints = passingScore
    try {
      await request<void>("quiz", `/api/admin/quizzes/${quizId}/bareme`, { method: "POST", body: { passingScore }, mock: undefined })
    } catch {
      // mock already updated
    }
  },
  adminAddQuestions: async (quizId: string, questions: Quiz["questions"]) => {
    const responses = await Promise.all(
      questions.map((q) =>
        request<unknown>("quiz", `/api/admin/quizzes/${quizId}/questions`, {
          method: "POST",
          body: {
            text: q.text,
            points: q.points ?? 1,
            orderIndex: 0,
            options: (q.options ?? []).map((opt, oi) => ({
              text: typeof opt === "string" ? opt : opt.text,
              correct: oi === (q.correctIndex ?? 0),
            })),
          },
        }),
      ),
    )
    const saved: Quiz["questions"] = responses.map((r) => {
      const rsp = r as { id: string; text: string; points: number; options: { id: string; text: string; correct: boolean }[] }
      return {
        id: rsp.id,
        text: rsp.text,
        points: rsp.points,
        options: (rsp.options ?? []).map((o) => ({ id: o.id, text: o.text })),
        correctIndex: (rsp.options ?? []).findIndex((o) => o.correct),
      }
    })
    const target = mock.mockQuizzes.find((q) => q.id === quizId)
    if (target) target.questions.push(...saved)
    return saved
  },
  adminAiGenerate: (quizId: string, data: { topic: string; count: number; difficulty?: string }) =>
    request<Quiz>("quiz", `/api/admin/quizzes/${quizId}/ai-generate`, {
      method: "POST",
      body: { courseContext: data.topic, questionCount: data.count, difficulty: data.difficulty ?? "MOYEN" },
      mock: mock.mockQuizzes[0],
    }).then(normalizeQuiz),
  adminGetCourseAnalytics: (courseId: string) =>
    request<CourseAnalytics>("quiz", `/api/admin/quizzes/course/${courseId}/analytics`, {
      mock: { courseId, quizCount: 3, submissionCount: 340, averageScore: 72, passRate: 68, difficultQuestions: [] },
    }),
}

/* ============================ NOTIFICATION SERVICE (8084) ============================ */
export const notificationApi = {
  streamUrl: () => `${process.env.NEXT_PUBLIC_NOTIFICATION_URL ?? "/backend/notification"}/api/notifications/stream`,
  list: async () => normalizeNotifications(await request<unknown>("notification", "/api/notifications", { mock: mock.mockNotifications })),
  markRead: (id: string) => request<void>("notification", `/api/notifications/${id}/read`, { method: "PUT", mock: undefined }),
  markAllRead: () => request<void>("notification", "/api/notifications/read-all", { method: "PUT", mock: undefined }),
  getSettings: async () =>
    normalizeNotificationSettings(await request<unknown>("notification", "/api/notifications/settings", { mock: mock.mockNotificationSettings })),
  updateSettings: async (data: NotificationSettings) =>
    normalizeNotificationSettings(
      await request<unknown>("notification", "/api/notifications/settings", {
        method: "PUT",
        body: toNotificationSettingRequest(data),
        mock: data,
      }),
    ),

  /* ---- Admin: diffusion de notifications (envoyer / modifier / supprimer) ---- */
  // Estimation du nombre de destinataires par public ciblé.
  recipientsFor: (audience: NotificationAudience): number => {
    // Called synchronously for preview; the real count is fetched async in the background.
    return 0
  },
  fetchRecipientsCount: async (audience: NotificationAudience): Promise<number> => {
    try {
      return await request<number>("notification", `/api/admin/notifications/recipients-count?audience=${audience}`, { mock: 0 })
    } catch {
      return 0
    }
  },
  listSent: () => request<AdminNotification[]>("notification", "/api/admin/notifications", { mock: mock.mockAdminNotifications }),
  send: async (data: { title: string; message: string; type: AdminNotification["type"]; audience: NotificationAudience }) => {
    const recipients = await notificationApi.fetchRecipientsCount(data.audience)
    const created: AdminNotification = {
      id: `an${Date.now()}`,
      title: data.title,
      message: data.message,
      type: data.type,
      audience: data.audience,
      recipients,
      createdAt: new Date().toISOString(),
    }
    mock.mockAdminNotifications.unshift(created)
    return request<AdminNotification>("notification", "/api/admin/notifications", { method: "POST", body: data, mock: created })
  },
  updateSent: async (id: string, data: { title: string; message: string; type: AdminNotification["type"]; audience: NotificationAudience }) => {
    const recipients = await notificationApi.fetchRecipientsCount(data.audience)
    const target = mock.mockAdminNotifications.find((n) => n.id === id)
    if (target) {
      Object.assign(target, data, { recipients })
    }
    return request<AdminNotification>("notification", `/api/admin/notifications/${id}`, { method: "PUT", body: data, mock: target ?? ({ id, ...data } as AdminNotification) })
  },
  removeSent: (id: string) => {
    const i = mock.mockAdminNotifications.findIndex((n) => n.id === id)
    if (i >= 0) mock.mockAdminNotifications.splice(i, 1)
    return request<void>("notification", `/api/admin/notifications/${id}`, { method: "DELETE", mock: undefined })
  },
}

/* ============================ ANALYTICS SERVICE (8085) ============================ */
export const analyticsApi = {
  learnerDashboard: async () => {
    const [courses, raw] = await Promise.allSettled([
      courseApi.listEnrolledCourses(),
      request<unknown>("analytics", "/api/analytics/learner/dashboard", {
        mock: undefined,
      }),
    ])
    const enrolled = courses.status === "fulfilled" ? (courses.value.content ?? courses.value) : []
    const analytics = raw.status === "fulfilled" ? normalizeLearnerDashboard(raw.value) : null

    const completed = enrolled.filter((c) => c.progress != null && c.progress >= 100).length
    const totalProgress = enrolled.reduce((s, c) => s + (c.progress ?? 0), 0)
    const hoursEstimate = enrolled.length > 0
      ? Math.max(1, Math.round((totalProgress / 100) * enrolled.length * 3))
      : 0

    return {
      enrolledCourses: enrolled.length,
      completedCourses: completed,
      hoursLearned: analytics?.hoursLearned ?? hoursEstimate,
      certificates: analytics?.certificates ?? completed,
      streakDays: analytics?.streakDays ?? 0,
      weeklyGoalMinutes: analytics?.weeklyGoalMinutes ?? 420,
      weeklyActivity: analytics?.weeklyActivity ?? emptyWeeklyActivity(),
      recentCourses: enrolled.length > 0
        ? enrolled.map((c) => ({ id: c.id, title: c.title, progress: c.progress ?? 0 }))
        : analytics?.recentCourses ?? [],
      skillsByCategory: analytics?.skillsByCategory ?? [],
      deadlines: analytics?.deadlines ?? [],
      achievements: analytics?.achievements ?? [],
    }
  },
  teacherDashboard: async () =>
    normalizeTeacherDashboard(
      await request<unknown>("analytics", "/api/analytics/teacher/dashboard", { mock: mock.mockTeacherDashboard }),
    ),
  teacherCourseStudents: (courseId: string) =>
    request<CourseStudent[]>("analytics", `/api/analytics/teacher/courses/${courseId}/students`, {
      mock: mock.mockCourseStudents[courseId] ?? [],
    }),
  teacherQuizDifficulties: (quizId: string) => {
    const quiz = mock.mockQuizzes.find((q) => q.id === quizId)
    const fallback = quiz
      ? quiz.questions
          .map((qst, i) => ({ questionId: qst.id, text: qst.text, failRate: [42, 12, 58, 27][i % 4] }))
          .sort((a, b) => b.failRate - a.failRate)
      : [
          { questionId: "q2", text: "Service discovery dans Spring Cloud", failRate: 42 },
          { questionId: "q1", text: "Avantage des microservices", failRate: 12 },
        ]
    return request<{ questionId: string; text: string; failRate: number }[]>(
      "analytics",
      `/api/analytics/teacher/quizzes/${quizId}/difficulties`,
      { mock: fallback },
    )
  },
  platformSummary: async () =>
    normalizePlatformSummary(
      await request<unknown>("analytics", "/api/analytics/admin/platform-summary", { mock: mock.mockPlatformSummary }),
    ),

  // ======================== MONKEYTYPE-STYLE ANALYTICS ========================
  learnerOverview: () =>
    request<LearnerOverview>("analytics", "/api/analytics/learner/overview", { mock: undefined }),

  learnerActivity: (days = 30) =>
    request<DailyActivityPoint[]>("analytics", `/api/analytics/learner/activity?days=${days}`, { mock: undefined }),

  learnerQuizHistory: (days = 90, limit = 50) =>
    request<QuizAttemptItem[]>("analytics", `/api/analytics/learner/quiz-history?days=${days}&limit=${limit}`, { mock: undefined }),

  learnerStreak: () =>
    request<StreakInfo>("analytics", "/api/analytics/learner/streak", { mock: undefined }),

  learnerXpHistory: (days = 30) =>
    request<XpHistoryPoint[]>("analytics", `/api/analytics/learner/xp-history?days=${days}`, { mock: undefined }),

  learnerAchievements: () =>
    request<AchievementItem[]>("analytics", "/api/analytics/learner/achievements", { mock: undefined }),
}

/* ============================ AI SERVICE (backend/ai) ============================ */
export const aiApi = {
  explain: (data: { question: string; correctAnswer: string; userAnswer: string; options: string[] }) =>
    request<{ explanation: string }>("ai", "/api/internal/ai/explain", { method: "POST", body: data }),
}

/* ======================== ACTIVITY HEATMAP & SCORE HISTORY ======================== */
export const activityApi = {
  learnerHeatmap: (period = "last12months") =>
    request<HeatmapDay[]>("course", `/api/learner/activity/heatmap?period=${period}`, { mock: [] }),

  learnerQuizHeatmap: (period = "last12months") =>
    request<HeatmapDay[]>("quiz", `/api/learner/activity/quiz-heatmap?period=${period}`, { mock: [] }),

  scoreHistory: () =>
    request<ScoreHistoryEntry[]>("quiz", "/api/learner/quizzes/score-history", { mock: [] }),

  teacherHeatmap: (period = "last12months") =>
    request<HeatmapDay[]>("course", `/api/teacher/activity/heatmap?period=${period}`, { mock: [] }),

  teacherQuizHeatmap: (period = "last12months") =>
    request<HeatmapDay[]>("quiz", `/api/teacher/activity/quiz-heatmap?period=${period}`, { mock: [] }),

  adminHeatmap: (period = "last12months") =>
    request<HeatmapDay[]>("course", `/api/admin/activity/heatmap?period=${period}`, { mock: [] }),

  adminQuizHeatmap: (period = "last12months") =>
    request<HeatmapDay[]>("quiz", `/api/admin/activity/quiz-heatmap?period=${period}`, { mock: [] }),
}

/* ============================ POMODORO (course-service 8082) ============================ */
export const pomodoroApi = {
  start: (data: { courseId?: string; sessionType?: string; workDurationMinutes?: number; breakDurationMinutes?: number }) =>
    request<PomodoroSession>("course", "/api/learner/pomodoro/start", {
      method: "POST",
      body: data,
      mock: {
        id: `pomo${Date.now()}`,
        learnerId: getStoredUser()?.id ?? "",
        courseId: data.courseId,
        sessionType: (data.sessionType as PomodoroSession["sessionType"]) ?? "WORK",
        cycleCount: 1,
        workDurationMinutes: data.workDurationMinutes ?? 25,
        breakDurationMinutes: data.breakDurationMinutes ?? 5,
        startedAt: new Date().toISOString(),
        completed: false,
      },
    }),

  complete: (sessionId: string) =>
    request<PomodoroSession>("course", `/api/learner/pomodoro/${sessionId}/complete`, {
      method: "POST",
      mock: {
        id: sessionId,
        learnerId: getStoredUser()?.id ?? "",
        sessionType: "WORK",
        cycleCount: 1,
        workDurationMinutes: 25,
        breakDurationMinutes: 5,
        startedAt: new Date(Date.now() - 1500000).toISOString(),
        endedAt: new Date().toISOString(),
        completed: true,
      },
    }),

  history: () =>
    request<PomodoroSession[]>("course", "/api/learner/pomodoro/history", { mock: [] }),

  stats: () =>
    request<PomodoroStats>("course", "/api/learner/pomodoro/stats", {
      mock: { completedSessions: 0, todayMinutes: 0 },
    }),
}

/* ============================ PLATFORM SERVICE (8087) ============================ */
export const platformApi = {
  // Public
  getFaq: () => request<FaqItem[]>("platform", "/api/public/platform/faq", { mock: mock.mockFaq }),
  getLegal: (type: string) => request<{ type: string; content: string }>("platform", `/api/public/platform/legal/${type}`, { mock: mock.mockLegalPages[type] ?? { type, content: "" } }),
  sendContact: (data: { name: string; email: string; subject: string; message: string }) =>
    request<void>("platform", "/api/public/platform/contact", { method: "POST", body: { senderName: data.name, senderEmail: data.email, subject: data.subject, message: data.message }, mock: undefined }),

  // Admin
  createFaq: (data: { question: string; answer: string }) => request<FaqItem>("platform", "/api/admin/platform/faq", { method: "POST", body: data, mock: { id: `f${Date.now()}`, ...data } }),
  updateFaq: (id: string, data: { question: string; answer: string }) => request<FaqItem>("platform", `/api/admin/platform/faq/${id}`, { method: "PUT", body: data, mock: { id, ...data } }),
  deleteFaq: (id: string) => request<void>("platform", `/api/admin/platform/faq/${id}`, { method: "DELETE", mock: undefined }),
  updateLegal: (data: { type: string; content: string }) => {
    mock.mockLegalPages[data.type] = { type: data.type, content: data.content }
    return request<void>("platform", "/api/admin/platform/legal", { method: "PUT", body: data, mock: undefined })
  },
  getContacts: async () => {
    const data = await request<unknown[]>("platform", "/api/admin/platform/contacts", { mock: mock.mockContacts })
    return Array.isArray(data) ? data.map(normalizeContactMessage) : []
  },
  getMyContacts: async (email: string) => {
    const data = await request<unknown[]>("platform", `/api/public/platform/contacts/by-email?email=${encodeURIComponent(email)}`)
    return Array.isArray(data) ? data.map(normalizeContactMessage) : []
  },
  resolveContact: (id: string, adminNotes?: string) =>
    request<void>("platform", `/api/admin/platform/contacts/${id}/resolve`, { method: "PUT", body: { adminNotes: adminNotes ?? "" }, mock: undefined }),
  replyToContact: (id: string, message: string) =>
    request<void>("platform", `/api/admin/platform/contacts/${id}/reply`, { method: "POST", body: { message }, mock: undefined }),
  getConfig: () => request<PlatformConfig>("platform", "/api/admin/platform/config", { mock: mock.mockPlatformConfig }),
  updateConfig: (data: PlatformConfig) => request<PlatformConfig>("platform", "/api/admin/platform/config", { method: "PUT", body: data, mock: data }),
}
