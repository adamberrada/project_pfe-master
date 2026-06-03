import type {
  Category,
  Chapter,
  Course,
  LearnerDashboard,
  Lesson,
  PlatformSummary,
  Quiz,
  QuizQuestion,
  SubCategory,
  TeacherDashboard,
} from "./types"

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null
}

function nestedId(value: unknown): string | undefined {
  const obj = asRecord(value)
  return obj?.id != null ? String(obj.id) : undefined
}

function nestedName(value: unknown): string | undefined {
  const obj = asRecord(value)
  return typeof obj?.name === "string" ? obj.name : undefined
}

/** Backend may send a plain string or a nested `{ id, name, ... }` object. */
function asDisplayString(value: unknown): string {
  if (typeof value === "string") return value
  return nestedName(value) ?? ""
}

export function normalizeLesson(raw: unknown): Lesson {
  const l = asRecord(raw) ?? {}
  let type = (l.type as string | undefined) ?? "TEXT"
  if (type === "EXTERNAL_LINK") type = "PDF"
  const lessonType = (type as Lesson["type"]) ?? "TEXT"
  let url = l.url as string | undefined
  let content = l.content as string | undefined
  if (!url && typeof l.videoUrl === "string") url = l.videoUrl
  if (!url && typeof l.externalUrl === "string") url = l.externalUrl
  if (!content && typeof l.textContent === "string") content = l.textContent

  return {
    id: String(l.id ?? ""),
    title: String(l.title ?? ""),
    durationMin: Number(l.durationMin ?? l.durationMinutes ?? 0),
    type: lessonType,
    url,
    content,
    completed: Boolean(l.completed),
    order: typeof l.orderIndex === "number" ? l.orderIndex : (l.order as number | undefined),
  }
}

export function normalizeChapter(raw: unknown): Chapter {
  const c = asRecord(raw) ?? {}
  const lessonsRaw = c.lessons
  const lessons = Array.isArray(lessonsRaw) ? lessonsRaw.map(normalizeLesson) : []
  return {
    id: String(c.id ?? ""),
    title: String(c.title ?? ""),
    lessons,
  }
}

/** Maps Spring Boot course-service DTOs to the frontend `Course` type. */
export function normalizeCourse(raw: unknown): Course {
  const c = asRecord(raw) ?? {}
  const categoryId = typeof c.categoryId === "string" ? c.categoryId : nestedId(c.category)
  const subCategoryId = typeof c.subCategoryId === "string" ? c.subCategoryId : nestedId(c.subCategory)
  const durationMinutes = Number(c.durationInMinutes ?? c.durationMinutes ?? 0)
  const durationHours =
    typeof c.durationHours === "number"
      ? c.durationHours
      : durationMinutes > 0
        ? Math.round((durationMinutes / 60) * 10) / 10
        : 0

  const chaptersRaw = c.chapters
  const chapters = Array.isArray(chaptersRaw) ? chaptersRaw.map(normalizeChapter) : undefined
  const lessonsCount =
    typeof c.lessonsCount === "number"
      ? c.lessonsCount
      : chapters?.reduce((n, ch) => n + ch.lessons.length, 0) ?? 0

  const tagsRaw = c.tags
  const tags = Array.isArray(tagsRaw) ? tagsRaw.map(String) : tagsRaw instanceof Set ? Array.from(tagsRaw).map(String) : []

  return {
    id: String(c.id ?? ""),
    title: String(c.title ?? ""),
    description: String(c.description ?? ""),
    teacher: String(c.teacher ?? c.instructorName ?? c.instructorId ?? "Enseignant"),
    teacherId: (c.teacherId as string | undefined) ?? (c.instructorId as string | undefined),
    categoryId: categoryId ?? "",
    category: asDisplayString(c.category),
    subCategoryId: subCategoryId ?? "",
    tags,
    level: (c.level as Course["level"]) ?? "BEGINNER",
    status: (c.status as Course["status"]) ?? "DRAFT",
    thumbnailUrl: c.thumbnailUrl as string | undefined,
    price: Number(c.price ?? 0),
    rating: Number(c.rating ?? 0),
    studentsCount: Number(c.studentsCount ?? 0),
    lessonsCount,
    durationHours,
    enrolled: c.enrolled as boolean | undefined,
    favorite: c.favorite as boolean | undefined,
    progress: c.progress as number | undefined,
    chapters,
    reviews: Array.isArray(c.reviews)
      ? c.reviews.map((r: Record<string, unknown>) => ({
          id: String(r.id ?? ""),
          author: String(r.author ?? r.learnerId ?? "Anonyme"),
          rating: Number(r.rating ?? 0),
          comment: String(r.comment ?? ""),
          createdAt: String(r.createdAt ?? ""),
        }))
      : [],
  }
}

export function normalizeCourses(raw: unknown): Course[] {
  if (!Array.isArray(raw)) return []
  return raw.map(normalizeCourse)
}

export function normalizeCategory(raw: unknown): Category {
  const c = asRecord(raw) ?? {}
  return {
    id: String(c.id ?? ""),
    name: String(c.name ?? ""),
    description: c.description as string | undefined,
  }
}

export function normalizeCategories(raw: unknown): Category[] {
  if (!Array.isArray(raw)) return []
  return raw.map(normalizeCategory)
}

export function normalizeSubCategory(raw: unknown): SubCategory {
  const s = asRecord(raw) ?? {}
  return {
    id: String(s.id ?? ""),
    name: String(s.name ?? ""),
    categoryId: String(s.categoryId ?? nestedId(s.category) ?? ""),
  }
}

export function normalizeSubCategories(raw: unknown): SubCategory[] {
  if (!Array.isArray(raw)) return []
  return raw.map(normalizeSubCategory)
}

export function normalizeQuizQuestion(raw: unknown): QuizQuestion {
  const q = asRecord(raw) ?? {}
  const optionsRaw = q.options
  const options = Array.isArray(optionsRaw)
    ? optionsRaw.map((option, index) => {
        const opt = asRecord(option) ?? {}
        return {
          id: String(opt.id ?? `option-${index}`),
          text: String(opt.text ?? ""),
        }
      })
    : []

  const correctIndex =
    typeof q.correctIndex === "number"
      ? q.correctIndex
      : Array.isArray(optionsRaw)
        ? optionsRaw.findIndex((option) => asRecord(option)?.correct === true)
        : -1

  return {
    id: String(q.id ?? ""),
    text: String(q.text ?? ""),
    options,
    correctIndex: correctIndex >= 0 ? correctIndex : undefined,
    points: Number(q.points ?? 1),
  }
}

export function normalizeQuiz(raw: unknown): Quiz {
  const q = asRecord(raw) ?? {}
  const questionsRaw = q.questions
  return {
    id: String(q.id ?? ""),
    title: String(q.title ?? ""),
    chapterId: String(q.chapterId ?? ""),
    courseId: q.courseId as string | undefined,
    durationMin: Number(q.durationMin ?? q.timeLimitInMinutes ?? 15),
    totalPoints: Number(q.totalPoints ?? q.passingScore ?? 0),
    questions: Array.isArray(questionsRaw) ? questionsRaw.map(normalizeQuizQuestion) : [],
    status: q.status as Quiz["status"],
  }
}

export function normalizeQuizzes(raw: unknown): Quiz[] {
  if (!Array.isArray(raw)) return []
  return raw.map(normalizeQuiz)
}

/** Maps frontend course payloads to course-service `CourseRequest`. */
export const WEEK_DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"] as const

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : []
}

function distributeMinutes(totalMinutes: number): { day: string; minutes: number }[] {
  const base = Math.floor(totalMinutes / WEEK_DAYS.length)
  const remainder = totalMinutes - base * WEEK_DAYS.length
  return WEEK_DAYS.map((day, i) => ({ day, minutes: base + (i < remainder ? 1 : 0) }))
}

export function emptyWeeklyActivity() {
  return WEEK_DAYS.map((day) => ({ day, minutes: 0 }))
}

/** Maps analytics-service DTOs to the dashboard shapes used by the UI. */
export function normalizeLearnerDashboard(raw: unknown): LearnerDashboard {
  const d = asRecord(raw) ?? {}
  if (typeof d.enrolledCourses === "number") {
    return {
      enrolledCourses: Number(d.enrolledCourses),
      completedCourses: Number(d.completedCourses ?? 0),
      hoursLearned: Number(d.hoursLearned ?? 0),
      certificates: Number(d.certificates ?? 0),
      streakDays: Number(d.streakDays ?? d.currentStreak ?? 0),
      totalXp: Number(d.totalXp ?? 0),
      level: Number(d.level ?? 1),
      weeklyGoalMinutes: Number(d.weeklyGoalMinutes ?? 420),
      weeklyActivity: Array.isArray(d.weeklyActivity) ? (d.weeklyActivity as LearnerDashboard["weeklyActivity"]) : emptyWeeklyActivity(),
      recentCourses: Array.isArray(d.recentCourses) ? (d.recentCourses as LearnerDashboard["recentCourses"]) : [],
      skillsByCategory: Array.isArray(d.skillsByCategory) ? (d.skillsByCategory as LearnerDashboard["skillsByCategory"]) : [],
      deadlines: Array.isArray(d.deadlines) ? (d.deadlines as LearnerDashboard["deadlines"]) : [],
      achievements: Array.isArray(d.achievements) ? (d.achievements as LearnerDashboard["achievements"]) : [],
    }
  }

  const totalMinutes = Number(d.totalTimeSpentInMinutes ?? 0)
  const lessons = Number(d.totalLessonsCompleted ?? 0)
  const suggestions = asStringArray(d.adaptiveSuggestions)
  const streak = asRecord(d.streak)

  return {
    enrolledCourses: lessons > 0 ? Math.max(1, Math.ceil(lessons / 3)) : 0,
    completedCourses: 0,
    hoursLearned: Math.round(totalMinutes / 60),
    certificates: 0,
    streakDays: Number(streak?.currentStreak ?? d.currentStreak ?? Math.max(0, Math.round(Number(d.engagementScore ?? 0)))),
    totalXp: Number(d.totalXp ?? 0),
    level: Number(d.level ?? 1),
    weeklyGoalMinutes: 420,
    weeklyActivity: totalMinutes > 0 ? distributeMinutes(totalMinutes) : emptyWeeklyActivity(),
    recentCourses: [],
    skillsByCategory: [],
    deadlines: suggestions.map((task, i) => ({
      id: `suggestion-${i}`,
      courseTitle: "Recommandation",
      task,
      dueDate: new Date(Date.now() + (i + 1) * 86400000).toISOString().slice(0, 10),
    })),
    achievements: [],
  }
}

export function normalizeTeacherDashboard(raw: unknown): TeacherDashboard {
  const d = asRecord(raw) ?? {}
  if (typeof d.totalCourses === "number") {
    return {
      totalCourses: Number(d.totalCourses),
      totalStudents: Number(d.totalStudents ?? 0),
      avgRating: Number(d.avgRating ?? 0),
      revenue: Number(d.revenue ?? 0),
      completionRate: Number(d.completionRate ?? 0),
      pendingReviews: Number(d.pendingReviews ?? 0),
      enrollmentsTrend: Array.isArray(d.enrollmentsTrend) ? (d.enrollmentsTrend as TeacherDashboard["enrollmentsTrend"]) : [],
      topCourses: Array.isArray(d.topCourses) ? (d.topCourses as TeacherDashboard["topCourses"]) : [],
      ratingBreakdown: Array.isArray(d.ratingBreakdown) ? (d.ratingBreakdown as TeacherDashboard["ratingBreakdown"]) : [],
      recentEnrollments: Array.isArray(d.recentEnrollments) ? (d.recentEnrollments as TeacherDashboard["recentEnrollments"]) : [],
    }
  }

  const totalStudents = Number(d.totalEnrollments ?? 0)
  const mostPopular = typeof d.mostPopularCourse === "string" ? d.mostPopularCourse : "N/A"
  const atRisk = asStringArray(d.atRiskLearners)
  const revenueRaw = d.totalRevenue
  const revenue =
    typeof revenueRaw === "number"
      ? revenueRaw
      : revenueRaw && typeof revenueRaw === "object" && "doubleValue" in (revenueRaw as object)
        ? Number((revenueRaw as { doubleValue?: () => number }).doubleValue?.() ?? 0)
        : Number(revenueRaw ?? 0)

  return {
    totalCourses: mostPopular !== "N/A" ? 1 : 0,
    totalStudents,
    avgRating: 4.5,
    revenue,
    completionRate: Math.round(Number(d.averageQuizSuccessRate ?? 0)),
    pendingReviews: atRisk.length,
    enrollmentsTrend: [],
    topCourses:
      mostPopular !== "N/A"
        ? [{ id: "popular", title: mostPopular, students: totalStudents, rating: 4.5 }]
        : [],
    ratingBreakdown: [
      { stars: 5, count: 0 },
      { stars: 4, count: 0 },
      { stars: 3, count: 0 },
      { stars: 2, count: 0 },
      { stars: 1, count: 0 },
    ],
    recentEnrollments: atRisk.map((learnerId, i) => ({
      id: `at-risk-${i}`,
      student: learnerId,
      course: "Élève à risque",
      date: new Date().toISOString(),
    })),
  }
}

export function normalizePlatformSummary(raw: unknown): PlatformSummary {
  const d = asRecord(raw) ?? {}
  if (typeof d.totalUsers === "number") {
    return {
      totalUsers: Number(d.totalUsers),
      totalCourses: Number(d.totalCourses ?? 0),
      totalRevenue: Number(d.totalRevenue ?? 0),
      totalXp: Number(d.totalXp ?? 0),
      pendingApprovals: Number(d.pendingApprovals ?? 0),
      activeLearners: Number(d.activeLearners ?? 0),
      newUsersThisMonth: Number(d.newUsersThisMonth ?? 0),
      usersByRole: Array.isArray(d.usersByRole) ? (d.usersByRole as PlatformSummary["usersByRole"]) : [],
      monthlyRevenue: Array.isArray(d.monthlyRevenue) ? (d.monthlyRevenue as PlatformSummary["monthlyRevenue"]) : [],
      userGrowth: Array.isArray(d.userGrowth) ? (d.userGrowth as PlatformSummary["userGrowth"]) : [],
      coursesByCategory: Array.isArray(d.coursesByCategory) ? (d.coursesByCategory as PlatformSummary["coursesByCategory"]) : [],
    }
  }

  const activeUsers = Number(d.activeUsers ?? 0)
  const enrollments = Number(d.globalEnrollments ?? 0)
  const categories = asStringArray(d.top5Categories)
  const revenueRaw = d.totalRevenue
  const revenue =
    typeof revenueRaw === "number"
      ? revenueRaw
      : revenueRaw && typeof revenueRaw === "object" && "doubleValue" in (revenueRaw as object)
        ? Number((revenueRaw as { doubleValue?: () => number }).doubleValue?.() ?? 0)
        : Number(revenueRaw ?? 0)

  let userGrowth: PlatformSummary["userGrowth"] = []
  const curve = d.activityCurve
  if (curve && typeof curve === "object" && !Array.isArray(curve)) {
    userGrowth = Object.entries(curve as Record<string, unknown>).map(([date, count]) => ({
      month: date.length >= 10 ? date.slice(5) : date,
      users: Number(count ?? 0),
    }))
  }

  const totalXp = Number(d.totalXp ?? 0)

  return {
    totalUsers: activeUsers,
    totalCourses: categories.length,
    totalRevenue: revenue,
    totalXp,
    pendingApprovals: 0,
    activeLearners: activeUsers,
    newUsersThisMonth: Math.max(0, Math.round(activeUsers * 0.1)),
    usersByRole: [
      { role: "Apprenants", count: activeUsers },
      { role: "Enseignants", count: Math.max(0, Math.round(enrollments / 50)) },
      { role: "Admins", count: 1 },
    ],
    monthlyRevenue: [],
    userGrowth,
    coursesByCategory: categories.map((category) => ({ category, count: 1 })),
  }
}

export function toCourseRequestBody(data: Partial<Course> & Record<string, unknown>) {
  const categoryId =
    (data.categoryId as string | undefined) ??
    nestedId(data.category) ??
    (typeof data.category === "string" ? undefined : "")

  const durationHours = data.durationHours as number | undefined
  const durationInMinutes =
    (data.durationInMinutes as number | undefined) ??
    (durationHours != null ? Math.round(durationHours * 60) : 0)

  return {
    title: data.title ?? "Nouveau cours",
    description: data.description ?? "",
    categoryId: categoryId ?? "",
    subCategoryId: data.subCategoryId as string | undefined,
    thumbnailUrl: data.thumbnailUrl as string | undefined,
    level: data.level ?? "BEGINNER",
    price: data.price ?? 0,
    durationInMinutes,
    tags: (data.tags as string[] | undefined) ?? [],
    instructorId: data.teacherId as string | undefined,
  }
}
