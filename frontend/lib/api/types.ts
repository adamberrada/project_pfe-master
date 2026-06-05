// Shared domain types used across the frontend.
// These are intentionally permissive so they adapt to your Spring Boot DTOs.

export type Role = "LEARNER" | "TEACHER" | "ADMIN"

export interface SocialLinks {
  website?: string
  linkedin?: string
  twitter?: string
  github?: string
}

export interface User {
  id: string
  name: string
  email: string
  role: Role
  avatarUrl?: string
  bio?: string
  /** Phone number used for SMS verification */
  phone?: string
  /** Whether the email address has been verified */
  emailVerified?: boolean
  /** Whether the phone number has been verified */
  phoneVerified?: boolean
  /** Preferred UI language, e.g. "fr", "en", "ar" */
  language?: string
  socials?: SocialLinks
  /** Account lifecycle status. PENDING teacher accounts await admin validation. */
  status?: AccountStatus
  /** Registration date (ISO string) */
  createdAt?: string
}

export type AccountStatus = "ACTIVE" | "PENDING" | "SUSPENDED"

export type CourseStatus = "DRAFT" | "SUBMITTED" | "PUBLISHED" | "ARCHIVED" | "REJECTED"

export interface Category {
  id: string
  name: string
  description?: string
}

export interface SubCategory {
  id: string
  name: string
  categoryId: string
}

export interface Lesson {
  id: string
  title: string
  durationMin: number
  type?: "VIDEO" | "TEXT" | "PDF"
  /** URL of the video (type VIDEO) or PDF file (type PDF) */
  url?: string
  /** Rich text / markdown body of the lesson (type TEXT) */
  content?: string
  completed?: boolean
  order?: number
}

export interface Chapter {
  id: string
  title: string
  lessons: Lesson[]
}

export interface Review {
  id: string
  author: string
  learnerId?: string
  courseId?: string
  rating: number
  comment: string
  createdAt: string
  updatedAt?: string
}

export interface Course {
  id: string
  title: string
  description: string
  teacher: string
  teacherId?: string
  categoryId?: string
  category?: string
  /** Sub-category id, used to navigate the category tree */
  subCategoryId?: string
  /** Free-form tags used for "Rechercher par tags" */
  tags?: string[]
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED"
  status: CourseStatus
  thumbnailUrl?: string
  price: number
  rating: number
  studentsCount: number
  lessonsCount: number
  durationHours: number
  enrolled?: boolean
  favorite?: boolean
  progress?: number
  chapters?: Chapter[]
  reviews?: Review[]
}

export interface QuizOption {
  id: string
  text: string
  correct?: boolean | null
}

export interface QuizQuestion {
  id: string
  text: string
  options: QuizOption[]
  correctIndex?: number
  points?: number
}

export interface Quiz {
  id: string
  title: string
  chapterId: string
  courseId?: string
  durationMin?: number
  totalPoints?: number
  questions: QuizQuestion[]
  status?: "DRAFT" | "VALIDATED"
}

export interface QuizAnswerDetail {
  questionId: string
  questionText: string
  selectedOptionId: string
  selectedOptionText: string
  correct: boolean
  pointsAwarded: number
  questionPoints: number
}

export interface QuizResult {
  id: string
  quizId: string
  learnerId: string
  scoreObtained: number
  maxScore: number
  passingScore: number
  passed: boolean
  answers: QuizAnswerDetail[]
  submittedAt: string
}

export interface CourseAnalytics {
  courseId: string
  quizCount: number
  submissionCount: number
  averageScore: number
  passRate: number
  difficultQuestions: { questionId: string; questionText: string; totalAttempts: number; failedAttempts: number; failureRate: number }[]
}

export interface GlobalQuizResults {
  quizCount: number
  submissionCount: number
  averageScore: number
  passRate: number
}

export interface QuizRemediation {
  id: string
  learnerId: string
  quizId: string
  detectedDifficulties: string
  recommendedLessons: string[]
  createdAt: string
}

export interface StudentScore {
  quizId: string
  quizTitle: string
  score: number
  total: number
  passed: boolean
  submittedAt?: string
}

export interface CourseStudent {
  id: string
  name: string
  email: string
  /** Course completion progress (0-100) */
  progress: number
  /** Average quiz score across all attempts (0-100) */
  avgScore: number
  quizzesTaken: number
  lastActive: string
  scores: StudentScore[]
}

export interface Notification {
  id: string
  title: string
  message: string
  read: boolean
  type: "INFO" | "SUCCESS" | "WARNING"
  createdAt: string
}

/** Audience ciblée par une notification diffusée par un administrateur. */
export type NotificationAudience = "ALL" | "LEARNER" | "TEACHER" | "SUBADMIN"

/** Notification diffusée (envoyée) par un administrateur vers un public ciblé. */
export interface AdminNotification {
  id: string
  title: string
  message: string
  type: "INFO" | "SUCCESS" | "WARNING"
  audience: NotificationAudience
  /** Nombre estimé de destinataires (calculé côté frontend). */
  recipients: number
  createdAt: string
}

export interface NotificationSettings {
  emailEnabled: boolean
  pushEnabled: boolean
  courseUpdates: boolean
  quizReminders: boolean
}

export interface LearnerDashboard {
  enrolledCourses: number
  completedCourses: number
  hoursLearned: number
  certificates: number
  streakDays: number
  totalXp: number
  level: number
  weeklyGoalMinutes: number
  weeklyActivity: { day: string; minutes: number }[]
  recentCourses: { id: string; title: string; progress: number }[]
  skillsByCategory: { category: string; mastery: number }[]
  deadlines: { id: string; courseTitle: string; task: string; dueDate: string }[]
  achievements: { id: string; title: string; description: string; date: string }[]
}

export interface TeacherDashboard {
  totalCourses: number
  totalStudents: number
  avgRating: number
  revenue: number
  completionRate: number
  pendingReviews: number
  enrollmentsTrend: { month: string; enrollments: number }[]
  topCourses: { id: string; title: string; students: number; rating: number }[]
  ratingBreakdown: { stars: number; count: number }[]
  recentEnrollments: { id: string; student: string; course: string; date: string }[]
}

export interface UserStatsResponse {
  totalUsers: number
  newUsersThisMonth: number
  usersByRole: { role: string; count: number }[]
  userGrowth: { month: string; users: number }[]
}

export interface CourseStatsResponse {
  totalCourses: number
  pendingApprovals: number
  coursesByCategory: { category: string; count: number }[]
}

export interface PlatformSummary {
  totalUsers: number
  totalCourses: number
  totalRevenue: number
  totalXp: number
  pendingApprovals: number
  activeLearners: number
  newUsersThisMonth: number
  usersByRole: { role: string; count: number }[]
  monthlyRevenue: { month: string; revenue: number }[]
  userGrowth: { month: string; users: number }[]
  coursesByCategory: { category: string; count: number }[]
}

export interface FaqItem {
  id: string
  question: string
  answer: string
}

export interface ContactMessage {
  id: string
  name: string
  email: string
  subject: string
  message: string
  resolved: boolean
  createdAt: string
}

export interface PomodoroSession {
  id: string
  learnerId: string
  courseId?: string
  sessionType: "WORK" | "SHORT_BREAK" | "LONG_BREAK"
  cycleCount: number
  workDurationMinutes: number
  breakDurationMinutes: number
  startedAt: string
  endedAt?: string
  completed: boolean
}

export interface PomodoroStats {
  completedSessions: number
  todayMinutes: number
}

export interface PlatformConfig {
  siteName: string
  supportEmail: string
  maintenanceMode: boolean
  allowRegistration: boolean
}

/** Informative / legal page types managed by the admin. */
export type LegalType = "about" | "privacy" | "terms"

export interface LegalPage {
  type: LegalType
  content: string
}

// ======================== MONKEYTYPE-STYLE ANALYTICS ========================

export interface DailyActivityPoint {
  date: string
  minutesSpent: number
  lessonsCompleted: number
  quizzesTaken: number
  xpEarned: number
}

export interface QuizAttemptItem {
  id: number
  quizId: string
  quizTitle: string
  courseId: string
  courseTitle: string
  scorePercent: number
  passed: boolean
  attemptedAt: string
}

export interface StreakInfo {
  currentStreak: number
  longestStreak: number
  lastActivityDate: string | null
  activeToday: boolean
}

export interface XpHistoryPoint {
  date: string
  amount: number
  reason: string
}

export interface AchievementItem {
  id: number
  code: string
  label: string
  description: string
  iconUrl?: string
  earnedAt: string
}

export interface CourseSuggestion {
  title: string
}

export interface PagedResponse<T> {
  content: T[]
  totalPages: number
  totalElements: number
  size: number
  number: number
  first: boolean
  last: boolean
  empty: boolean
}

// ======================== ACTIVITY HEATMAP & SCORE HISTORY ========================

export interface HeatmapDay {
  date: string
  count: number
}

export interface ScoreHistoryEntry {
  id: string
  quizId: string
  quizTitle: string
  courseId: string
  scoreObtained: number
  maxScore: number
  percentage: number
  passed: boolean
  submittedAt: string
}

export interface LearnerOverview {
  learnerId: string
  totalTimeSpentInMinutes: number
  totalLessonsCompleted: number
  totalQuizzesTaken: number
  totalXp: number
  level: number
  currentStreak: number
  longestStreak: number
  averageQuizScore: number
  bestQuizScore: number
  bestQuizTitle: string
  weeklyActivityCount: number
  achievementsUnlocked: number
  recentActivity: DailyActivityPoint[]
  recentQuizzes: QuizAttemptItem[]
  streak: StreakInfo
  achievements: AchievementItem[]
}
