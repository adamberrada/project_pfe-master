import type {
  AdminNotification,
  Category,
  ContactMessage,
  Course,
  CourseStatsResponse,
  FaqItem,
  LearnerDashboard,
  Notification,
  NotificationSettings,
  CourseStudent,
  PlatformConfig,
  PlatformSummary,
  Quiz,
  QuizResult,
  SubCategory,
  TeacherDashboard,
  User,
  UserStatsResponse,
} from "./types"

export const mockUsers: Record<string, User> = {
  LEARNER: { id: "u1", name: "Sara Bennani", email: "learner@edu.ma", role: "LEARNER" },
  TEACHER: { id: "u2", name: "Karim Idrissi", email: "teacher@edu.ma", role: "TEACHER" },
  ADMIN: { id: "u3", name: "Admin Root", email: "admin@edu.ma", role: "ADMIN" },
}

export const mockCategories: Category[] = []

export const mockSubCategories: SubCategory[] = []

export const mockCourses: Course[] = []

const DEFAULT_QUIZZES: Quiz[] = [
  {
    id: "quiz1",
    title: "Quiz - Introduction aux Microservices",
    chapterId: "ch1",
    courseId: "course1",
    durationMin: 15,
    totalPoints: 20,
    status: "VALIDATED",
    questions: [
      {
        id: "q1",
        text: "Quel est l'avantage principal des microservices ?",
        options: [
          { id: "o1", text: "Déploiement indépendant" },
          { id: "o2", text: "Code plus court" },
          { id: "o3", text: "Moins de serveurs" },
          { id: "o4", text: "Pas de base de données" },
        ],
        correctIndex: 0,
        points: 10,
      },
      {
        id: "q2",
        text: "Quel outil sert au service discovery dans Spring Cloud ?",
        options: [
          { id: "o5", text: "Hibernate" },
          { id: "o6", text: "Eureka" },
          { id: "o7", text: "Maven" },
          { id: "o8", text: "JUnit" },
        ],
        correctIndex: 1,
        points: 10,
      },
    ],
  },
  {
    id: "quiz2",
    title: "Quiz - Service Discovery",
    chapterId: "ch2",
    courseId: "course1",
    durationMin: 20,
    totalPoints: 20,
    status: "VALIDATED",
    questions: [
      {
        id: "q3",
        text: "Quel composant équilibre la charge côté client ?",
        options: [
          { id: "o9", text: "Ribbon / LoadBalancer" },
          { id: "o10", text: "Eureka Server" },
          { id: "o11", text: "Config Server" },
          { id: "o12", text: "Zuul" },
        ],
        correctIndex: 0,
        points: 10,
      },
      {
        id: "q4",
        text: "Quel est le rôle d'un Eureka Server ?",
        options: [
          { id: "o13", text: "Stocker les données" },
          { id: "o14", text: "Enregistrer les services" },
          { id: "o15", text: "Compiler le code" },
          { id: "o16", text: "Gérer les logs" },
        ],
        correctIndex: 1,
        points: 10,
      },
    ],
  },
]

function loadQuizzes(): Quiz[] {
  if (typeof window === "undefined") return DEFAULT_QUIZZES
  try {
    const saved = localStorage.getItem("edu_mock_quizzes")
    if (saved) return JSON.parse(saved)
  } catch { /* ignore */ }
  return DEFAULT_QUIZZES
}

export const mockQuizzes: Quiz[] = loadQuizzes()

export function persistQuizzes() {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem("edu_mock_quizzes", JSON.stringify(mockQuizzes))
  } catch { /* ignore */ }
}

export const mockQuizResult: QuizResult = {
  id: "sub1",
  quizId: "quiz1",
  learnerId: "u1",
  scoreObtained: 15,
  maxScore: 20,
  passingScore: 12,
  passed: true,
  submittedAt: "2025-09-15T10:00:00Z",
  answers: [
    { questionId: "q1", questionText: "Quel est l'avantage principal des microservices ?", selectedOptionId: "o1", selectedOptionText: "Déploiement indépendant", correct: true, pointsAwarded: 10, questionPoints: 10 },
    { questionId: "q2", questionText: "Quel outil sert au service discovery dans Spring Cloud ?", selectedOptionId: "o6", selectedOptionText: "Eureka", correct: true, pointsAwarded: 5, questionPoints: 10 },
  ],
}

export const mockCourseStudents: Record<string, CourseStudent[]> = {}

export const mockNotifications: Notification[] = [
  { id: "n1", title: "Nouveau cours disponible", message: "Le cours 'React & Next.js' a été publié.", read: false, type: "INFO", createdAt: "2025-09-20T10:00:00Z" },
  { id: "n2", title: "Quiz réussi", message: "Vous avez réussi le quiz Microservices avec 75%.", read: false, type: "SUCCESS", createdAt: "2025-09-19T14:30:00Z" },
  { id: "n3", title: "Rappel", message: "N'oubliez pas de compléter le chapitre 2.", read: true, type: "WARNING", createdAt: "2025-09-18T09:00:00Z" },
]

// Mutable list so the preview reflects send/update/delete broadcast actions.
export const mockAdminNotifications: AdminNotification[] = [
  { id: "an1", title: "Maintenance planifiée", message: "La plateforme sera indisponible dimanche de 2h à 4h.", type: "WARNING", audience: "ALL", recipients: 5420, createdAt: "2025-09-21T08:00:00Z" },
  { id: "an2", title: "Nouvelle session de cours", message: "Une nouvelle promotion ouvre en octobre, inscrivez-vous !", type: "INFO", audience: "LEARNER", recipients: 4800, createdAt: "2025-09-20T12:00:00Z" },
  { id: "an3", title: "Validation des cours", message: "Merci de soumettre vos cours avant la fin du mois.", type: "INFO", audience: "TEACHER", recipients: 600, createdAt: "2025-09-19T09:30:00Z" },
  { id: "an4", title: "Réunion des modérateurs", message: "Point hebdomadaire des sous-admins jeudi à 15h.", type: "SUCCESS", audience: "SUBADMIN", recipients: 20, createdAt: "2025-09-18T16:00:00Z" },
]

export const mockNotificationSettings: NotificationSettings = {
  emailEnabled: true,
  pushEnabled: false,
  courseUpdates: true,
  quizReminders: true,
}

export const mockLearnerDashboard: LearnerDashboard = {
  enrolledCourses: 4,
  completedCourses: 1,
  hoursLearned: 28,
  certificates: 1,
  streakDays: 12,
  weeklyGoalMinutes: 420,
  weeklyActivity: [
    { day: "Lun", minutes: 45 },
    { day: "Mar", minutes: 60 },
    { day: "Mer", minutes: 30 },
    { day: "Jeu", minutes: 90 },
    { day: "Ven", minutes: 50 },
    { day: "Sam", minutes: 120 },
    { day: "Dim", minutes: 20 },
  ],
  recentCourses: [
    { id: "course1", title: "Microservices avec Spring Boot", progress: 65 },
    { id: "course2", title: "React & Next.js de A à Z", progress: 30 },
  ],
  skillsByCategory: [
    { category: "Backend", mastery: 78 },
    { category: "Frontend", mastery: 62 },
    { category: "DevOps", mastery: 45 },
    { category: "Bases de données", mastery: 70 },
    { category: "Cloud", mastery: 38 },
  ],
  deadlines: [
    { id: "d1", courseTitle: "Microservices avec Spring Boot", task: "Quiz - Service Discovery", dueDate: "2025-10-03" },
    { id: "d2", courseTitle: "React & Next.js de A à Z", task: "Projet - App de tâches", dueDate: "2025-10-07" },
    { id: "d3", courseTitle: "Microservices avec Spring Boot", task: "Quiz - API Gateway", dueDate: "2025-10-12" },
  ],
  achievements: [
    { id: "a1", title: "Première certification", description: "Terminé votre premier cours", date: "2025-09-15" },
    { id: "a2", title: "Série de 7 jours", description: "Appris 7 jours d'affilée", date: "2025-09-22" },
    { id: "a3", title: "Quiz parfait", description: "100% à un quiz", date: "2025-09-28" },
  ],
}

export const mockTeacherDashboard: TeacherDashboard = {
  totalCourses: 3,
  totalStudents: 2130,
  avgRating: 4.7,
  revenue: 0,
  completionRate: 64,
  pendingReviews: 5,
  enrollmentsTrend: [
    { month: "Avr", enrollments: 120 },
    { month: "Mai", enrollments: 180 },
    { month: "Juin", enrollments: 240 },
    { month: "Juil", enrollments: 200 },
    { month: "Août", enrollments: 310 },
    { month: "Sep", enrollments: 420 },
  ],
  topCourses: [
    { id: "course1", title: "Microservices avec Spring Boot", students: 1240, rating: 4.8 },
    { id: "course2", title: "React & Next.js de A à Z", students: 890, rating: 4.6 },
  ],
  ratingBreakdown: [
    { stars: 5, count: 1450 },
    { stars: 4, count: 520 },
    { stars: 3, count: 110 },
    { stars: 2, count: 35 },
    { stars: 1, count: 15 },
  ],
  recentEnrollments: [
    { id: "e1", student: "Sara Bennani", course: "Microservices avec Spring Boot", date: "2025-09-29" },
    { id: "e2", student: "Omar Fassi", course: "React & Next.js de A à Z", date: "2025-09-28" },
    { id: "e3", student: "Leila Karimi", course: "Microservices avec Spring Boot", date: "2025-09-27" },
    { id: "e4", student: "Yassine Alaoui", course: "React & Next.js de A à Z", date: "2025-09-26" },
  ],
}

export const mockPlatformSummary: PlatformSummary = {
  totalUsers: 5420,
  totalCourses: 156,
  totalRevenue: 0,
  pendingApprovals: 8,
  activeLearners: 3120,
  newUsersThisMonth: 480,
  usersByRole: [
    { role: "Apprenants", count: 4800 },
    { role: "Enseignants", count: 600 },
    { role: "Admins", count: 20 },
  ],
  monthlyRevenue: [
    { month: "Avr", revenue: 12000 },
    { month: "Mai", revenue: 15000 },
    { month: "Juin", revenue: 18000 },
    { month: "Juil", revenue: 16000 },
    { month: "Août", revenue: 22000 },
    { month: "Sep", revenue: 28000 },
  ],
  userGrowth: [
    { month: "Avr", users: 3200 },
    { month: "Mai", users: 3700 },
    { month: "Juin", users: 4100 },
    { month: "Juil", users: 4500 },
    { month: "Août", users: 4940 },
    { month: "Sep", users: 5420 },
  ],
  coursesByCategory: [
    { category: "Développement", count: 64 },
    { category: "Data Science", count: 38 },
    { category: "Design", count: 26 },
    { category: "Business", count: 18 },
    { category: "Marketing", count: 10 },
  ],
}

export const mockFaq: FaqItem[] = [
  { id: "f1", question: "Comment m'inscrire à un cours ?", answer: "Cliquez sur 'S'inscrire' sur la page du cours." },
  { id: "f2", question: "Les cours sont-ils certifiants ?", answer: "Oui, un certificat est délivré à la fin de chaque cours complété." },
]

export const mockContacts: ContactMessage[] = [
  { id: "m1", name: "Ahmed Tazi", email: "ahmed@mail.com", subject: "Problème de connexion", message: "Bonjour, je n'arrive plus à me connecter à mon compte depuis hier. J'ai essayé de réinitialiser mon mot de passe mais je ne reçois aucun e-mail. Pouvez-vous m'aider rapidement ? Merci d'avance.", resolved: false, createdAt: "2025-09-18" },
  { id: "m3", name: "Youssef Benali", email: "y.benali@mail.com", subject: "Certificat non disponible", message: "J'ai terminé le cours « Introduction à React » à 100 % mais le certificat n'apparaît pas dans mon espace. Est-ce normal ?", resolved: false, createdAt: "2025-09-17" },
  { id: "m4", name: "Fatima Zahra", email: "fz.amrani@mail.com", subject: "Suggestion de nouveau cours", message: "Bonjour, serait-il possible d'ajouter un cours sur le développement mobile avec Flutter ? Beaucoup d'étudiants seraient intéressés.", resolved: false, createdAt: "2025-09-16" },
  { id: "m2", name: "Leila K.", email: "leila@mail.com", subject: "Demande de remboursement", message: "Je souhaite obtenir un remboursement pour un cours acheté par erreur la semaine dernière. Merci de me préciser la procédure à suivre.", resolved: true, createdAt: "2025-09-10" },
  { id: "m5", name: "Omar Idrissi", email: "omar.idrissi@mail.com", subject: "Vidéo qui ne charge pas", message: "La vidéo du module 3 reste bloquée sur l'écran de chargement. J'ai testé sur plusieurs navigateurs sans succès.", resolved: true, createdAt: "2025-09-05" },
]

export const mockPlatformConfig: PlatformConfig = {
  siteName: "EduPlatform",
  supportEmail: "support@eduplatform.ma",
  maintenanceMode: false,
  allowRegistration: true,
}

// Mutable list so the preview reflects add/update/delete user actions.
export const mockAdminUsers: User[] = [
  { id: "u1", name: "Sara Bennani", email: "sara.bennani@edu.ma", role: "LEARNER", status: "ACTIVE", createdAt: "2025-01-12" },
  { id: "u2", name: "Karim Idrissi", email: "karim.idrissi@edu.ma", role: "TEACHER", status: "ACTIVE", createdAt: "2024-11-03" },
  { id: "u3", name: "Admin Root", email: "admin@edu.ma", role: "ADMIN", status: "ACTIVE", createdAt: "2024-09-01" },
  { id: "u4", name: "Omar Fassi", email: "omar.fassi@edu.ma", role: "LEARNER", status: "ACTIVE", createdAt: "2025-02-20" },
  { id: "u5", name: "Leila Karimi", email: "leila.karimi@edu.ma", role: "LEARNER", status: "SUSPENDED", createdAt: "2025-03-08" },
  { id: "u6", name: "Nadia Alaoui", email: "nadia.alaoui@edu.ma", role: "TEACHER", status: "PENDING", createdAt: "2025-09-25" },
  { id: "u7", name: "Hicham Berrada", email: "hicham.berrada@edu.ma", role: "TEACHER", status: "PENDING", createdAt: "2025-09-28" },
  { id: "u8", name: "Salma Riad", email: "salma.riad@edu.ma", role: "TEACHER", status: "ACTIVE", createdAt: "2025-05-14" },
  { id: "u9", name: "Yassine Alaoui", email: "yassine.alaoui@edu.ma", role: "LEARNER", status: "ACTIVE", createdAt: "2025-06-30" },
  { id: "u10", name: "Mehdi Sub-Admin", email: "mehdi.admin@edu.ma", role: "ADMIN", status: "ACTIVE", createdAt: "2025-04-18" },
]

export const mockLegalPages: Record<string, { type: string; content: string }> = {
  about: {
    type: "about",
    content:
      "EduPlatform est une plateforme d'apprentissage en ligne qui connecte apprenants et enseignants autour de cours de qualité. Notre mission est de rendre l'éducation accessible à tous.",
  },
  privacy: {
    type: "privacy",
    content:
      "Nous respectons votre vie privée. Les données collectées servent uniquement à améliorer votre expérience d'apprentissage et ne sont jamais revendues à des tiers.",
  },
  terms: {
    type: "terms",
    content:
      "En utilisant EduPlatform, vous acceptez nos conditions générales d'utilisation. L'accès aux cours est soumis aux règles décrites dans le présent document.",
  },
}

export const mockUserStats: UserStatsResponse = {
  totalUsers: 5420,
  newUsersThisMonth: 480,
  usersByRole: [
    { role: "Apprenants", count: 4800 },
    { role: "Enseignants", count: 600 },
    { role: "Administrateurs", count: 20 },
  ],
  userGrowth: [
    { month: "Avr", users: 3200 },
    { month: "Mai", users: 3700 },
    { month: "Juin", users: 4100 },
    { month: "Juil", users: 4500 },
    { month: "Août", users: 4940 },
    { month: "Sep", users: 5420 },
  ],
}

export const mockCourseStats: CourseStatsResponse = {
  totalCourses: 156,
  pendingApprovals: 8,
  coursesByCategory: [
    { category: "Développement", count: 64 },
    { category: "Data Science", count: 28 },
    { category: "DevOps", count: 22 },
    { category: "IA & Machine Learning", count: 18 },
    { category: "Soft Skills", count: 24 },
  ],
}
