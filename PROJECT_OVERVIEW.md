# E-Learning Platform — Complete Project Overview

## Stack
- **Frontend**: Next.js 16.2.6, React 19, TypeScript, Tailwind CSS v4, Radix UI, Recharts
- **Backend**: Java 25, Spring Boot 4.0.6, Spring Security, Hibernate/JPA
- **Database**: MySQL `elearning_db` (shared, each service manages own tables via `ddl-auto=update`)
- **Auth**: JWT (Bearer token in `Authorization` header), role-based with `X-User-Id` / `X-User-Role` headers for inter-service
- **Build**: Maven per service

## Architecture — 7 Microservices + Frontend

### Frontend (`localhost:3000`)
Uses Next.js App Router. All API calls go through Next.js rewrites (`next.config.mjs`) for same-origin proxying:
```
/backend/auth/*     → http://localhost:8081/*
/backend/course/*   → http://localhost:8082/*
/backend/quiz/*     → http://localhost:8083/*
/backend/notification/* → http://localhost:8084/*
/backend/analytics/* → http://localhost:8085/*
/backend/ai/*       → http://localhost:8086/*
/backend/platform/* → http://localhost:8087/*
```

#### Key Files
- `next.config.mjs` — rewrites, `allowedDevOrigins: ['192.168.56.1', '169.254.9.184']`
- `lib/api/config.ts` — `SERVICES` map (auth, course, quiz, notification, analytics, ai, platform)
- `lib/api/client.ts` — `request<T>()` helper with JWT injection, mock fallback, error handling
- `lib/api/index.ts` — 9 API objects: `authApi`, `userApi`, `adminUserApi`, `courseApi`, `quizApi`, `notificationApi`, `analyticsApi`, `pomodoroApi`, `platformApi`
- `lib/api/types.ts` — all TypeScript interfaces (User, Course, Quiz, Notification, etc.)
- `lib/api/mappers.ts` — 20+ normalizer functions mapping backend DTOs to frontend types
- `lib/api/token.ts` — JWT storage/get/set
- `lib/api/mock.ts` — mock data fallback (disabled by default)

#### Pages (27 total)
**Public**: `/` (landing), `/login`, `/register`

**Learner** (`/learner/` layout — 7 nav items: Dashboard, Catalogue, Mes cours, Notifications, Mes messages, Contact, Profil):
- `/learner` — LearnerDashboardPage
- `/learner/catalog` — CatalogPage
- `/learner/courses` — MyCoursesPage
- `/learner/courses/[id]` — LearnerCourseDetailPage
- `/learner/notifications` — LearnerNotificationsPage
- `/learner/messages` — LearnerMessagesPage
- `/learner/contact` — LearnerContactPage
- `/learner/profile` — LearnerProfilePage

**Teacher** (`/teacher/` layout — 7 nav items: Dashboard, Mes cours, Étudiants, Analytics, Notifications, Contact, Profil):
- `/teacher` — TeacherDashboardPage
- `/teacher/courses` — TeacherCoursesPage
- `/teacher/courses/[id]` — ManageCoursePage
- `/teacher/students` — TeacherStudentsPage
- `/teacher/analytics` — TeacherAnalyticsPage
- `/teacher/notifications` — TeacherNotificationsPage
- `/teacher/contact` — TeacherContactPage
- `/teacher/profile` — TeacherProfilePage

**Admin** (`/admin/` layout — 8 nav items: Dashboard, Utilisateurs, Cours, Catégories, Messages, Notifications, Plateforme, Profil):
- `/admin` — AdminDashboardPage
- `/admin/users` — AdminUsersPage
- `/admin/courses` — AdminCoursesPage
- `/admin/courses/[id]` — AdminCourseDetailPage
- `/admin/categories` — AdminCategoriesPage
- `/admin/contacts` — AdminContactsPage
- `/admin/notifications` — AdminNotificationsPage
- `/admin/platform` — AdminPlatformPage
- `/admin/profile` — AdminProfilePage
- `/admin/analytics` — AdminAnalyticsPage
- `/admin/quizzes` — AdminQuizzesPage

#### Key Components
- `auth-provider.tsx` — AuthContext with `login()`, `register()`, `logout()`, `user`, `loading`
- `dashboard-shell.tsx` — Sidebar + header + maintenance/branding overlay
- `contact-form.tsx` — Reusable contact form (auto-fills name/email for logged-in users)
- `ai-assistant.tsx` — Floating chat with AI service
- `pomodoro-context.tsx` — Global Pomodoro timer state + 3 break games (Memory, Tic-Tac-Toe, 2048)
- `floating-pomodoro.tsx` — Compact timer widget in header
- `quiz-runner.tsx` — Quiz taking UI
- `admin/contacts-inbox.tsx` — Admin contact management with reply
- `admin/notification-broadcast.tsx` — Admin notification broadcasting
- `ui/` — ~30 Radix-based primitives (button, card, dialog, tabs, etc.)

#### i18n / Internationalization
- **Library**: `react-i18next` + `i18next`
- **Languages**: French (default), English, Arabic (RTL)
- **Translation files**: `frontend/lib/i18n/locales/{fr,en,ar}.json` (~200 keys each covering nav, dashboards, profile, auth, games, common)
- **LanguageProvider** (`frontend/components/language-provider.tsx`): syncs i18n language with `AuthProvider.user.language`, sets `<html lang>` and `dir` (RTL for Arabic)
- **Coverage**: Landing, login, register, all nav layouts, dashboard-shell, learner/teacher/admin dashboards, all profile pages, games hub, chess components

#### Activity Tracking
- **ActivityHeatmap** (`activity-views.tsx`): GitHub-style 12-month CSS grid heatmap showing daily lessons + quiz submissions (course + quiz data merged)
- **WorkCalendar** (`activity-views.tsx`): Traditional month-view calendar with activity intensity dots, prev/next navigation, today highlight, today's activity summary
- Data sources: `activityApi.{learner,teacher,admin}Heatmap()` and `activityApi.{learner,teacher,admin}QuizHeatmap()` from course/quiz services
- Heatmap shown on learner dashboard (Activity tab), teacher dashboard, admin dashboard, and all profile pages

#### Games
- **Games hub** (`/learner/games`): Card grid with Chess (vs AI 1000 ELO or local 2-player), Memory, Tic-Tac-Toe, 2048 (latter 3 coming soon)
- **Chess AI** (`chess-ai.tsx`): Uses `chess.js` with minimax + alpha-beta pruning (depth 3), Unicode piece symbols, legal move highlighting
- **Chess local 2-player** (`chess-game.tsx`): Same-device multiplayer, capture tracking, piece promotion dialog, flip board button
- **Chess rating system**: ~1000 ELO equivalent AI strength

#### Default Users (created by DataInitializer in auth-service)
| Email | Password | Role |
|-------|----------|------|
| admin@elearning.com | admin123 | ADMIN |
| jean.dupont@email.com | password123 | TEACHER |
| marie.martin@email.com | password123 | LEARNER |

---

### 1. Auth-Service (`localhost:8081`)
- **DB**: MySQL `elearning_db` (table: `users`)
- **Entity**: `User` (id UUID, firstname, lastname, email, password, role ENUM, status, emailVerified, phoneVerified, language, socials, createdAt)
- **Role enum**: `ERole { ROLE_STUDENT, ROLE_INSTRUCTOR, ROLE_ADMIN }`
- **Status enum**: `AccountStatus { ACTIVE, PENDING, SUSPENDED }`

**Endpoints:**
- `POST /api/auth/register` — Register {name, email, password, role}
- `POST /api/auth/login` — Login {email, password, role?}
- `POST /api/auth/logout` — Logout
- `GET /api/auth/me` — Current user
- `GET /api/auth/health` — Health check
- `PUT /api/users/me` — Update profile
- `PUT /api/users/me/password` — Change password
- `POST /api/users/me/email/verification` — Request email verification
- `POST /api/users/me/email/verification/confirm` — Confirm email {code}
- `POST /api/users/me/phone/verification` — Request phone verification {phone}
- `POST /api/users/me/phone/verification/confirm` — Confirm phone {code}
- `PUT /api/users/me/language` — Set language {language}
- `PUT /api/users/me/socials` — Update social links
- `DELETE /api/users/me` — Delete account
- `GET /api/admin/users` — List all users (admin)
- `POST /api/admin/users` — Create user (admin)
- `PUT /api/admin/users/{id}` — Update user (admin)
- `DELETE /api/admin/users/{id}` — Delete user (admin)
- `POST /api/admin/users/{id}/validate` — Validate teacher account
- `GET /api/internal/users/ids` — Return flat list of all user IDs (internal)
- `GET /api/internal/users/by-email?email=...` — Return user by email (internal)

**Security**: `JwtAuthenticationFilter` reads JWT from `Authorization: Bearer` header. `HeaderAuthenticationFilter` reads `X-User-Id` / `X-User-Role` headers for internal calls.

**Role mapping** (`RoleMapper`): `ROLE_ADMIN→ADMIN`, `ROLE_INSTRUCTOR→TEACHER`, `ROLE_STUDENT→LEARNER`

---

### 2. Course-Service (`localhost:8082`)
- **DB**: MySQL `elearning_db` (tables: courses, chapters, lessons, categories, sub_categories, enrollments, reviews, pomodoro_sessions)

**Entities:**
- `Course` (id, title, description, instructorId, categoryId, subCategoryId, level, status, price, durationInMinutes, tags, thumbnailUrl, createdAt)
- `Chapter` (id, courseId, title, orderIndex)
- `Lesson` (id, chapterId, title, type, durationMinutes, videoUrl, externalUrl, textContent, orderIndex)
- `Category` (id, name, description)
- `SubCategory` (id, name, categoryId)
- `Enrollment` (id, learnerId, courseId, enrolledAt, progress, completed)
- `Review` (id, courseId, learnerId, rating, comment, createdAt)
- `PomodoroSession` (id, learnerId, courseId, sessionType, cycleCount, workDurationMinutes, breakDurationMinutes, startedAt, endedAt, completed)

**Endpoints:**
- `GET /api/public/courses` — List published courses
- `GET /api/public/courses/{id}` — Get published course
- `GET /api/public/courses/{id}/outline` — Get course outline
- `GET /api/public/categories` — List categories
- `GET /api/public/sub-categories` — List sub-categories
- `GET /api/learner/courses` — List enrolled courses
- `POST /api/learner/courses/{id}/enrollment` — Enroll
- `DELETE /api/learner/courses/{id}/enrollment` — Unenroll
- `POST /api/learner/lessons/{id}/complete` — Complete lesson
- `POST /api/learner/courses/{id}/favorites` — Toggle favorite
- `POST /api/learner/courses/{id}/reviews` — Add review
- `POST /api/learner/pomodoro/start` — Start pomodoro session
- `POST /api/learner/pomodoro/{id}/complete` — Complete pomodoro
- `GET /api/learner/pomodoro/history` — Pomodoro history
- `GET /api/learner/pomodoro/stats` — Pomodoro stats
- `POST /api/teacher/courses/upload/thumbnail` — Upload thumbnail file
- `POST /api/teacher/courses/upload/video` — Upload video file
- `GET /api/teacher/courses` — List teacher's courses
- `POST /api/teacher/courses` — Create course
- `GET /api/teacher/courses/{id}` — Get teacher course
- `PUT /api/teacher/courses/{id}` — Update course
- `DELETE /api/teacher/courses/{id}` — Delete course
- `POST /api/teacher/courses/{id}/submit` — Submit for approval
- `POST /api/teacher/courses/{id}/archive` — Archive
- `POST /api/teacher/courses/{id}/chapters` — Create chapter
- `PUT /api/teacher/courses/{id}/chapters/{chId}` — Update chapter
- `DELETE /api/teacher/courses/{id}/chapters/{chId}` — Delete chapter
- `POST /api/teacher/courses/{id}/chapters/{chId}/lessons` — Create lesson
- `PUT /api/teacher/courses/{id}/chapters/{chId}/lessons/{lId}` — Update lesson
- `DELETE /api/teacher/courses/{id}/chapters/{chId}/lessons/{lId}` — Delete lesson
- `PUT /api/teacher/courses/{id}/chapters/{chId}/lessons/order` — Reorder lessons
- `GET /api/admin/courses` — List all courses (admin)
- `GET /api/admin/courses/{id}` — Get course (admin)
- `POST /api/admin/courses` — Create course (admin)
- `PUT /api/admin/courses/{id}` — Update course (admin)
- `DELETE /api/admin/courses/{id}` — Delete course (admin)
- `POST /api/admin/courses/{id}/approve` — Approve/publish course
- `POST /api/admin/courses/{id}/reject` — Reject course {reason}
- `GET /api/admin/categories` — List categories (admin)
- `POST /api/admin/categories` — Create category
- `PUT /api/admin/categories/{id}` — Update category
- `DELETE /api/admin/categories/{id}` — Delete category
- `GET /api/admin/sub-categories` — List sub-categories (admin)
- `POST /api/admin/sub-categories` — Create sub-category
- `PUT /api/admin/sub-categories/{id}` — Update sub-category
- `DELETE /api/admin/sub-categories/{id}` — Delete sub-category
- (plus admin chapter/lesson CRUD matching teacher pattern)

---

### 3. Quiz-Service (`localhost:8083`)
- **DB**: MySQL `elearning_db` (tables: quizzes, questions, options, quiz_attempts, answers)

**Entities:**
- `Quiz` (id, courseId, chapterId, title, timeLimitInMinutes, passingScore, status, createdAt)
- `Question` (id, quizId, text, points, orderIndex)
- `Option` (id, questionId, text, correct)
- `QuizAttempt` (id, quizId, learnerId, score, answeredAt)
- `Answer` (id, attemptId, questionId, selectedOptionId, correct)

**Endpoints:**
- `GET /api/learner/quizzes/chapter/{chapterId}` — Get quiz by chapter
- `POST /api/learner/quizzes/{quizId}/submit` — Submit answers {answers: [{questionId, optionId}]}
- `GET /api/learner/quizzes/{quizId}/results` — Get quiz results
- `GET /api/learner/quizzes/{quizId}/remediation` — Get remediation suggestions
- `GET /api/teacher/quizzes/chapter/{chapterId}` — Get teacher's quiz
- `POST /api/teacher/quizzes` — Create quiz
- `PUT /api/teacher/quizzes/{id}` — Update quiz
- `DELETE /api/teacher/quizzes/{id}` — Delete quiz
- `POST /api/teacher/quizzes/{id}/questions` — Add question
- `DELETE /api/teacher/quizzes/{id}/questions/{qId}` — Remove question
- `POST /api/teacher/quizzes/{id}/chrono` — Set time limit
- `POST /api/teacher/quizzes/{id}/bareme` — Set passing score
- `POST /api/teacher/quizzes/{id}/ai-generate` — AI generate questions
- `GET /api/teacher/quizzes/course/{courseId}/analytics` — Course quiz analytics
- `GET /api/admin/quizzes/chapter/{chapterId}` — Get quiz (admin)
- `POST /api/admin/quizzes` — Create quiz (admin)
- `PUT /api/admin/quizzes/{id}` — Update quiz (admin)
- `DELETE /api/admin/quizzes/{id}` — Delete quiz (admin)
- `POST /api/admin/quizzes/{id}/questions` — Add question (admin)
- `DELETE /api/admin/quizzes/{id}/questions/{qId}` — Remove question (admin)
- `POST /api/admin/quizzes/{id}/chrono` — Set time limit (admin)
- `POST /api/admin/quizzes/{id}/bareme` — Set passing score (admin)
- `POST /api/admin/quizzes/{id}/ai-generate` — AI generate (admin)
- `GET /api/admin/quizzes/{id}/validate` — Validate quiz
- `DELETE /api/admin/quizzes/{id}/inappropriate` — Flag as inappropriate
- `GET /api/admin/quizzes/global-results` — Global quiz stats
- `GET /api/admin/quizzes/course/{courseId}/analytics` — Course analytics (admin)

---

### 4. Notification-Service (`localhost:8084`)
- **DB**: MySQL `elearning_db` (tables: notifications, notification_settings, admin_notifications)

**Entities:**
- `Notification` (id, userId, title, message, type, read, createdAt)
- `NotificationSettings` (id, userId, emailEnabled, pushEnabled, channelType)
- `AdminNotification` (id, title, message, type, audience, createdAt)

**Endpoints:**
- `GET /api/notifications` — List user's notifications
- `GET /api/notifications/stream` — SSE stream for real-time notifications
- `PUT /api/notifications/{id}/read` — Mark notification as read
- `PUT /api/notifications/read-all` — Mark all as read
- `GET /api/notifications/settings` — Get notification settings
- `PUT /api/notifications/settings` — Update notification settings
- `POST /api/internal/notifications/send` — Send notification (internal inter-service)
- `GET /api/admin/notifications` — List admin broadcast notifications
- `POST /api/admin/notifications` — Send broadcast notification
- `PUT /api/admin/notifications/{id}` — Update broadcast
- `DELETE /api/admin/notifications/{id}` — Delete broadcast
- `GET /api/admin/notifications/recipients-count?audience=...` — Count recipients by audience

---

### 5. Analytics-Service (`localhost:8085`)
- **DB**: MySQL `elearning_db` (tables: activity_events, weekly_activity_logs)

**Endpoints:**
- `GET /api/analytics/learner/dashboard` — Learner dashboard data
- `GET /api/analytics/teacher/dashboard` — Teacher dashboard data
- `GET /api/analytics/teacher/courses/{courseId}/students` — Course student list
- `GET /api/analytics/teacher/quizzes/{quizId}/difficulties` — Quiz difficulty analysis
- `GET /api/analytics/admin/platform-summary` — Admin platform summary
- `POST /api/analytics/internal/ingest` — Ingest activity event (internal)

---

### 6. AI-Service (`localhost:8086`)
- **DB**: none
- **External API**: OpenRouter (configured in application.properties as spring.ai.openai)
- **Default model**: `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`
- **API key**: `OPENAI_API_KEY` env var (default: `dummy` — service warns at startup if not set)

**Endpoints:**
- `POST /api/internal/ai/generate-quiz` — Generate quiz via AI {courseContent, questionCount, difficulty}
- `POST /api/internal/ai/analyze-failures` — Analyze student failures {failureData}
- `POST /api/internal/ai/generate-remediation` — Generate remediation plan {wrongAnswers, learnerContext}
- `POST /api/internal/ai/chat` — Chat with AI assistant {messages: [{role, content}]}

---

### 7. Platform-Service (`localhost:8087`)
- **DB**: MySQL `elearning_db` (tables: contact_messages, faq_items, legal_pages, platform_configurations)

**Entities:**
- `ContactMessage` (id, senderName, senderEmail, subject, message, status ENUM, adminNotes, createdAt, resolvedAt)
- `FaqItem` (id, question, answer)
- `LegalPage` (id, type, content)
- `PlatformConfiguration` (id, siteName, supportEmail, maintenanceMode, allowRegistration, maxUploadSizeInMb)

**Endpoints:**
- `POST /api/public/platform/contact` — Submit contact message {senderName, senderEmail, subject, message}
- `GET /api/public/platform/contacts/by-email?email=...` — Get user's contact history
- `GET /api/public/platform/faq` — Get FAQ
- `GET /api/public/platform/legal/{type}` — Get legal page (about/privacy/terms)
- `GET /api/admin/platform/contacts` — List all contacts (admin)
- `POST /api/admin/platform/contacts/{id}/reply` — Reply to contact {message}
- `PUT /api/admin/platform/contacts/{id}/resolve` — Resolve contact {adminNotes}
- `POST /api/admin/platform/faq` — Create FAQ
- `PUT /api/admin/platform/faq/{id}` — Update FAQ
- `DELETE /api/admin/platform/faq/{id}` — Delete FAQ
- `PUT /api/admin/platform/legal` — Update legal page {type, content}
- `GET /api/admin/platform/config` — Get platform config
- `PUT /api/admin/platform/config` — Update platform config

## Cross-Cutting Concerns

### CORS
Each service has `elearning.cors.allowed-origins` with:
`http://localhost:3000, http://127.0.0.1:3000, http://169.254.9.184:3000`

### Security
- Auth service: `JwtAuthenticationFilter` validates JWT from `Authorization: Bearer`
- All other services: `HeaderAuthenticationFilter` reads `X-User-Id` / `X-User-Role` headers (set by the frontend via `request()` helper), with fallback to JWT Bearer token decoding

### Authentication Flow
1. Frontend calls `POST /backend/auth/api/auth/login` (proxied to auth-service:8081)
2. Auth-service validates credentials, returns JWT token in response body + user object
3. Frontend stores JWT in localStorage via `lib/api/token.ts`
4. Every subsequent API call through `request()` helper attaches `Authorization: Bearer <jwt>` + `X-User-Id` / `X-User-Role` headers
5. Other services verify via `HeaderAuthenticationFilter` (extracts userId/role from headers or decodes JWT)

## Known Issues
1. **MySQL permissions**: `C:\ProgramData\MySQL\MySQL Server 8.0\Data\` needs `icacls` grant for `mysqld` to start. Workaround: run `mysqld --console --datadir="C:\ProgramData\MySQL\MySQL Server 8.0\Data"` from Administrator terminal.
2. **AI service**: Requires `OPENAI_API_KEY` env var. Without it, the chat returns "Le service IA n'est pas configure" instead of 503.
3. **Mock fallback**: Disabled by default (`NEXT_PUBLIC_USE_MOCK=true` to re-enable).
4. **Analytics-service**: Was H2 in-memory — **migrated to MySQL** for persistent real-time tracking.
