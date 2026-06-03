package com.anouar.elearning.analytics.service;

import com.anouar.elearning.analytics.dto.*;
import com.anouar.elearning.analytics.entity.*;
import com.anouar.elearning.analytics.exception.NotFoundException;
import com.anouar.elearning.analytics.repository.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AnalyticsService {
    private final CourseMetricRepository courseRepo;
    private final LearnerDailyActivityRepository learnerRepo;
    private final QuizPerformanceSummaryRepository quizRepo;
    private final LearnerQuizAttemptRepository quizAttemptRepo;
    private final XpTransactionRepository xpRepo;
    private final AchievementRepository achievementRepo;

    private static final int XP_LESSON = 10;
    private static final int XP_QUIZ_PASS = 25;
    private static final int XP_QUIZ_FAIL = 5;
    private static final int XP_DAILY = 2;
    private static final int XP_PER_LEVEL = 100;

    // ======================== LEARNER ANALYTICS ========================

    public LearnerOverviewDTO learnerOverview(String learnerId) {
        List<LearnerDailyActivity> acts = learnerRepo.findByLearnerIdOrderByActivityDateDesc(learnerId);
        long totalTime = acts.stream().mapToLong(LearnerDailyActivity::getTimeSpentInMinutes).sum();
        int lessons = acts.stream().mapToInt(LearnerDailyActivity::getLessonsCompletedCount).sum();
        int quizzes = acts.stream().mapToInt(LearnerDailyActivity::getQuizTakenCount).sum();
        long totalXp = xpRepo.totalXpByLearnerId(learnerId);
        int level = calculateLevel(totalXp);

        List<LearnerQuizAttempt> allAttempts = quizAttemptRepo.findByLearnerIdOrderByAttemptedAtDesc(learnerId);
        double avgScore = allAttempts.stream().mapToDouble(LearnerQuizAttempt::getScorePercent).average().orElse(0.0);
        LearnerQuizAttempt best = allAttempts.stream().max(Comparator.comparingDouble(LearnerQuizAttempt::getScorePercent)).orElse(null);

        int weeklyCount = learnerRepo.findByLearnerIdAndActivityDateAfterOrderByActivityDateAsc(learnerId, LocalDate.now().minusDays(7))
                .stream().mapToInt(LearnerDailyActivity::getLessonsCompletedCount).sum();

        StreakDTO streak = calculateStreak(learnerId);
        int achievementsCount = (int) achievementRepo.countByLearnerId(learnerId);

        List<DailyActivityDTO> recentActivity = acts.stream().limit(30)
                .map(a -> new DailyActivityDTO(a.getActivityDate().toString(), a.getTimeSpentInMinutes(),
                        a.getLessonsCompletedCount(), a.getQuizTakenCount(), a.getXpEarned()))
                .toList();

        List<QuizAttemptDTO> recentQuizzes = allAttempts.stream().limit(10)
                .map(a -> new QuizAttemptDTO(a.getId(), a.getQuizId(), a.getQuizTitle(), a.getCourseId(),
                        a.getCourseTitle(), a.getScorePercent(), a.isPassed(), a.getAttemptedAt().toString()))
                .toList();

        List<AchievementDTO> achievements = achievementRepo.findByLearnerIdOrderByEarnedAtDesc(learnerId)
                .stream().map(a -> new AchievementDTO(a.getId(), a.getCode(), a.getLabel(), a.getDescription(),
                        a.getIconUrl(), a.getEarnedAt().toString()))
                .toList();

        return new LearnerOverviewDTO(learnerId, totalTime, lessons, quizzes, totalXp, level,
                streak.currentStreak(), streak.longestStreak(), avgScore,
                best != null ? best.getScorePercent() : 0.0,
                best != null ? best.getQuizTitle() : "",
                weeklyCount, achievementsCount, recentActivity, recentQuizzes, streak, achievements);
    }

    public List<DailyActivityDTO> learnerActivity(String learnerId, int days) {
        LocalDate since = LocalDate.now().minusDays(days - 1);
        List<LearnerDailyActivity> acts = learnerRepo.findByLearnerIdAndActivityDateBetweenOrderByActivityDateAsc(learnerId, since, LocalDate.now());
        Set<LocalDate> existing = acts.stream().map(LearnerDailyActivity::getActivityDate).collect(Collectors.toSet());
        List<DailyActivityDTO> result = new ArrayList<>();
        for (int i = 0; i < days; i++) {
            LocalDate d = since.plusDays(i);
            if (existing.contains(d)) {
                LearnerDailyActivity a = acts.stream().filter(act -> act.getActivityDate().equals(d)).findFirst().get();
                result.add(new DailyActivityDTO(d.toString(), a.getTimeSpentInMinutes(), a.getLessonsCompletedCount(), a.getQuizTakenCount(), a.getXpEarned()));
            } else {
                result.add(new DailyActivityDTO(d.toString(), 0, 0, 0, 0));
            }
        }
        return result;
    }

    public List<QuizAttemptDTO> learnerQuizHistory(String learnerId, int days, int limit) {
        LocalDateTime since = LocalDateTime.now().minusDays(days);
        return quizAttemptRepo.findByLearnerIdAndAttemptedAtAfterOrderByAttemptedAtAsc(learnerId, since)
                .stream().limit(limit)
                .map(a -> new QuizAttemptDTO(a.getId(), a.getQuizId(), a.getQuizTitle(), a.getCourseId(),
                        a.getCourseTitle(), a.getScorePercent(), a.isPassed(), a.getAttemptedAt().toString()))
                .toList();
    }

    public StreakDTO learnerStreak(String learnerId) {
        return calculateStreak(learnerId);
    }

    public List<XpHistoryDTO> learnerXpHistory(String learnerId, int days) {
        LocalDateTime since = LocalDateTime.now().minusDays(days);
        return xpRepo.findByLearnerIdAndCreatedAtAfterOrderByCreatedAtAsc(learnerId, since)
                .stream()
                .map(x -> new XpHistoryDTO(x.getCreatedAt().format(DateTimeFormatter.ISO_LOCAL_DATE), x.getAmount(), x.getReason()))
                .toList();
    }

    public List<AchievementDTO> learnerAchievements(String learnerId) {
        return achievementRepo.findByLearnerIdOrderByEarnedAtDesc(learnerId)
                .stream().map(a -> new AchievementDTO(a.getId(), a.getCode(), a.getLabel(), a.getDescription(),
                        a.getIconUrl(), a.getEarnedAt().toString()))
                .toList();
    }

    // ======================== ACHIEVEMENT ENGINE ========================

    @Transactional
    public List<Achievement> checkAndAwardAchievements(String learnerId) {
        List<Achievement> newAchievements = new ArrayList<>();
        long totalXp = xpRepo.totalXpByLearnerId(learnerId);
        long quizCount = quizAttemptRepo.countByLearnerId(learnerId);
        List<LearnerDailyActivity> acts = learnerRepo.findByLearnerIdOrderByActivityDateDesc(learnerId);
        int totalLessons = acts.stream().mapToInt(LearnerDailyActivity::getLessonsCompletedCount).sum();
        StreakDTO streak = calculateStreak(learnerId);

        newAchievements.addAll(checkAchievement(learnerId, "FIRST_LESSON", "Première leçon", "Compléter votre première leçon", totalLessons >= 1));
        newAchievements.addAll(checkAchievement(learnerId, "FIRST_QUIZ", "Premier quiz", "Passer votre premier quiz", quizCount >= 1));
        newAchievements.addAll(checkAchievement(learnerId, "TEN_LESSONS", "Déterminé", "Compléter 10 leçons", totalLessons >= 10));
        newAchievements.addAll(checkAchievement(learnerId, "FIFTY_LESSONS", "Assidu", "Compléter 50 leçons", totalLessons >= 50));
        newAchievements.addAll(checkAchievement(learnerId, "HUNDRED_LESSONS", "Dévoué", "Compléter 100 leçons", totalLessons >= 100));
        newAchievements.addAll(checkAchievement(learnerId, "TEN_QUIZZES", "Quizzer", "Passer 10 quiz", quizCount >= 10));
        newAchievements.addAll(checkAchievement(learnerId, "FIFTY_QUIZZES", "Expert en quiz", "Passer 50 quiz", quizCount >= 50));
        newAchievements.addAll(checkAchievement(learnerId, "STREAK_7", "Semaine productive", "Maintenir une série de 7 jours", streak.longestStreak() >= 7));
        newAchievements.addAll(checkAchievement(learnerId, "STREAK_30", "Mois de dévouement", "Maintenir une série de 30 jours", streak.longestStreak() >= 30));
        newAchievements.addAll(checkAchievement(learnerId, "SCHOLAR", "Scholar", "Gagner 1000 XP au total", totalXp >= 1000));
        newAchievements.addAll(checkAchievement(learnerId, "XP_HUNTER", "Chasseur d'XP", "Gagner 5000 XP au total", totalXp >= 5000));

        return newAchievements;
    }

    private List<Achievement> checkAchievement(String learnerId, String code, String label, String description, boolean condition) {
        if (!condition) return List.of();
        if (achievementRepo.findByLearnerIdAndCode(learnerId, code).isPresent()) return List.of();
        Achievement a = achievementRepo.save(Achievement.builder()
                .learnerId(learnerId).code(code).label(label).description(description)
                .earnedAt(LocalDateTime.now()).build());
        return List.of(a);
    }

    // ======================== STREAK CALCULATION ========================

    private StreakDTO calculateStreak(String learnerId) {
        List<LearnerDailyActivity> acts = learnerRepo.findByLearnerIdOrderByActivityDateDesc(learnerId);
        if (acts.isEmpty()) return new StreakDTO(0, 0, null, false);

        Set<LocalDate> activeDates = acts.stream().map(LearnerDailyActivity::getActivityDate).collect(Collectors.toSet());
        List<LocalDate> sorted = activeDates.stream().sorted(Comparator.reverseOrder()).toList();

        LocalDate today = LocalDate.now();
        LocalDate yesterday = today.minusDays(1);
        boolean activeToday = sorted.get(0).equals(today);

        int currentStreak = 0;
        LocalDate check = activeToday ? today : yesterday;
        for (LocalDate d : sorted) {
            if (d.equals(check)) {
                currentStreak++;
                check = check.minusDays(1);
            } else if (d.isBefore(check)) {
                break;
            }
        }
        if (!activeToday && currentStreak == 0 && sorted.get(0).equals(yesterday)) {
            currentStreak = 1;
        }

        int longestStreak = 0;
        int tempStreak = 0;
        List<LocalDate> ascending = activeDates.stream().sorted().toList();
        LocalDate prev = null;
        for (LocalDate d : ascending) {
            if (prev == null) {
                tempStreak = 1;
            } else if (d.equals(prev.plusDays(1))) {
                tempStreak++;
            } else {
                tempStreak = 1;
            }
            longestStreak = Math.max(longestStreak, tempStreak);
            prev = d;
        }

        return new StreakDTO(activeToday ? currentStreak : 0, longestStreak,
                sorted.get(0).toString(), activeToday);
    }

    // ======================== XP SYSTEM ========================

    private int calculateLevel(long totalXp) {
        return (int) (totalXp / XP_PER_LEVEL) + 1;
    }

    @Transactional
    public XpTransaction awardXp(String learnerId, int amount, String reason, String referenceId) {
        XpTransaction xp = xpRepo.save(XpTransaction.builder()
                .learnerId(learnerId).amount(amount).reason(reason)
                .referenceId(referenceId).createdAt(LocalDateTime.now()).build());

        LocalDate today = LocalDate.now();
        LearnerDailyActivity act = learnerRepo.findByLearnerIdAndActivityDate(learnerId, today)
                .orElse(LearnerDailyActivity.builder().learnerId(learnerId).activityDate(today).build());
        act.setXpEarned(act.getXpEarned() + amount);
        learnerRepo.save(act);

        return xp;
    }

    // ======================== EXISTING DASHBOARDS ========================

    public LearnerDashboardDTO learnerDashboard(String learnerId) {
        List<LearnerDailyActivity> acts = learnerRepo.findByLearnerIdOrderByActivityDateDesc(learnerId);
        long totalTime = acts.stream().mapToLong(LearnerDailyActivity::getTimeSpentInMinutes).sum();
        int lessons = acts.stream().mapToInt(LearnerDailyActivity::getLessonsCompletedCount).sum();
        long days = acts.stream().map(LearnerDailyActivity::getActivityDate).distinct().count();
        double engagement = days == 0 ? 0.0 : (double) lessons / days;
        long totalXp = xpRepo.totalXpByLearnerId(learnerId);
        int level = calculateLevel(totalXp);
        StreakDTO streak = calculateStreak(learnerId);
        List<String> recentQuiz = acts.stream().limit(5)
                .map(a -> "quizzesTaken=" + a.getQuizTakenCount() + "@" + a.getActivityDate()).toList();
        List<String> suggestions = new ArrayList<>(List.of("Revoir les quiz en echec", "Completer 2 lecons cette semaine"));
        if (streak.currentStreak() > 0) suggestions.add(0, "Serie en cours: " + streak.currentStreak() + " jours!");
        return new LearnerDashboardDTO(learnerId, totalTime, lessons, recentQuiz, engagement,
                totalXp, level, streak.currentStreak(), suggestions);
    }

    public TeacherDashboardDTO teacherDashboard(String teacherId) {
        List<CourseMetric> courses = courseRepo.findByTeacherId(teacherId);
        BigDecimal totalRevenue = courses.stream().map(CourseMetric::getTotalRevenue).reduce(BigDecimal.ZERO, BigDecimal::add);
        long totalEnrollments = courses.stream().mapToLong(CourseMetric::getTotalEnrollments).sum();
        String mostPopular = courses.stream().max(Comparator.comparingLong(CourseMetric::getTotalEnrollments))
                .map(CourseMetric::getTitle).orElse("N/A");
        Set<String> courseIds = new HashSet<>(courses.stream().map(CourseMetric::getCourseId).toList());
        double avgQuiz = quizRepo.findAll().stream()
                .filter(q -> courseIds.contains(q.getCourseId()))
                .mapToDouble(QuizPerformanceSummary::getGlobalSuccessRate).average().orElse(0.0);
        List<String> atRisk = learnerRepo.findAll().stream()
                .collect(HashMap<String, LocalDate>::new,
                        (m, a) -> m.merge(a.getLearnerId(), a.getActivityDate(),
                                (d1, d2) -> d1.isAfter(d2) ? d1 : d2), HashMap::putAll)
                .entrySet().stream()
                .filter(e -> e.getValue().isBefore(LocalDate.now().minusDays(14)))
                .map(Map.Entry::getKey).toList();
        return new TeacherDashboardDTO(teacherId, totalRevenue, totalEnrollments, mostPopular, avgQuiz, atRisk);
    }

    public Map<String, Object> studentsByCourse(String courseId) {
        Map<String, Object> result = new HashMap<>();
        List<Map<String, Object>> items = learnerRepo.findAll().stream()
                .collect(HashMap<String, List<LearnerDailyActivity>>::new,
                        (m, a) -> m.computeIfAbsent(a.getLearnerId(), k -> new ArrayList<>()).add(a), HashMap::putAll)
                .entrySet().stream().map(e -> {
                    int lessons = e.getValue().stream().mapToInt(LearnerDailyActivity::getLessonsCompletedCount).sum();
                    LocalDate last = e.getValue().stream().map(LearnerDailyActivity::getActivityDate)
                            .max(LocalDate::compareTo).orElse(LocalDate.MIN);
                    boolean atRisk = last.isBefore(LocalDate.now().minusDays(14));
                    return Map.<String, Object>of("learnerId", e.getKey(), "progressLessons", lessons,
                            "lastActivity", last.toString(), "alert", atRisk ? "AT_RISK" : "OK");
                }).toList();
        result.put("courseId", courseId);
        result.put("students", items);
        return result;
    }

    public Map<String, Object> quizDifficulties(String quizId) {
        QuizPerformanceSummary s = quizRepo.findByQuizId(quizId)
                .orElseThrow(() -> new NotFoundException("Quiz summary not found"));
        return Map.of("quizId", s.getQuizId(), "globalSuccessRate", s.getGlobalSuccessRate(),
                "hardestQuestionId", s.getHardestQuestionId(), "totalAttempts", s.getTotalAttempts());
    }

    public GlobalAnalyticsDTO adminSummary() {
        long activeUsers = learnerRepo.countByActivityDateAfter(LocalDate.now().minusDays(30));
        long enrollments = courseRepo.findAll().stream().mapToLong(CourseMetric::getTotalEnrollments).sum();
        BigDecimal revenue = courseRepo.findAll().stream().map(CourseMetric::getTotalRevenue)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long totalXp = xpRepo.findAll().stream().mapToLong(XpTransaction::getAmount).sum();
        Map<String, Long> curve = new LinkedHashMap<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate d = LocalDate.now().minusDays(i);
            long c = learnerRepo.findAll().stream().filter(a -> a.getActivityDate().equals(d)).count();
            curve.put(d.toString(), c);
        }
        return new GlobalAnalyticsDTO(activeUsers, enrollments, revenue, totalXp,
                List.of("Programming", "Data Science", "DevOps", "AI", "Soft Skills"),
                curve, activeUsers == 0 ? 0.0 : (double) enrollments / activeUsers);
    }

    // ======================== INTERNAL INGESTION ========================

    @Transactional
    public CourseMetric ingestEnrollment(EnrollmentEventRequest req) {
        CourseMetric metric = courseRepo.findByCourseId(req.courseId()).orElse(
                CourseMetric.builder().courseId(req.courseId()).teacherId(req.teacherId())
                        .title(req.courseTitle()).totalRevenue(BigDecimal.ZERO).updatedAt(Instant.now()).build());
        metric.setTeacherId(req.teacherId());
        metric.setTitle(req.courseTitle());
        metric.setTotalEnrollments(metric.getTotalEnrollments() + 1);
        metric.setTotalRevenue(metric.getTotalRevenue().add(req.amount()));
        metric.setUpdatedAt(Instant.now());
        return courseRepo.save(metric);
    }

    @Transactional
    public LearnerDailyActivity ingestLessonComplete(LessonCompleteEventRequest req) {
        LocalDate date = req.activityDate() == null ? LocalDate.now() : req.activityDate();
        LearnerDailyActivity act = learnerRepo.findByLearnerIdAndActivityDate(req.learnerId(), date)
                .orElse(LearnerDailyActivity.builder().learnerId(req.learnerId()).activityDate(date).build());
        act.setTimeSpentInMinutes(act.getTimeSpentInMinutes() + req.minutesSpent());
        act.setLessonsCompletedCount(act.getLessonsCompletedCount() + req.lessonsCompleted());
        act.setXpEarned(act.getXpEarned() + (req.lessonsCompleted() * XP_LESSON));
        learnerRepo.save(act);

        awardXp(req.learnerId(), req.lessonsCompleted() * XP_LESSON, "lesson_complete", null);
        checkAndAwardAchievements(req.learnerId());
        return act;
    }

    @Transactional
    public QuizPerformanceSummary ingestQuizSubmit(QuizSubmitEventRequest req) {
        QuizPerformanceSummary q = quizRepo.findByQuizId(req.quizId()).orElse(
                QuizPerformanceSummary.builder().quizId(req.quizId()).courseId(req.courseId())
                        .totalAttempts(0).globalSuccessRate(0).build());
        double newRate = ((q.getGlobalSuccessRate() * q.getTotalAttempts()) + req.scorePercent())
                / (q.getTotalAttempts() + 1);
        q.setTotalAttempts(q.getTotalAttempts() + 1);
        q.setGlobalSuccessRate(newRate);
        q.setHardestQuestionId(req.hardestQuestionId());
        quizRepo.save(q);

        LearnerDailyActivity act = learnerRepo.findByLearnerIdAndActivityDate(req.learnerId(), LocalDate.now())
                .orElse(LearnerDailyActivity.builder().learnerId(req.learnerId()).activityDate(LocalDate.now()).build());
        act.setQuizTakenCount(act.getQuizTakenCount() + 1);
        learnerRepo.save(act);

        int xpAmount = req.scorePercent() >= 60 ? XP_QUIZ_PASS : XP_QUIZ_FAIL;
        awardXp(req.learnerId(), xpAmount, "quiz_submit", req.quizId());
        checkAndAwardAchievements(req.learnerId());
        return q;
    }

    @Transactional
    public LearnerQuizAttempt ingestQuizAttempt(QuizAttemptEventRequest req) {
        LearnerQuizAttempt attempt = quizAttemptRepo.save(LearnerQuizAttempt.builder()
                .learnerId(req.learnerId()).quizId(req.quizId()).quizTitle(req.quizTitle())
                .courseId(req.courseId()).courseTitle(req.courseTitle())
                .scorePercent(req.scorePercent()).passed(req.passed())
                .attemptedAt(LocalDateTime.now()).build());

        LearnerDailyActivity act = learnerRepo.findByLearnerIdAndActivityDate(req.learnerId(), LocalDate.now())
                .orElse(LearnerDailyActivity.builder().learnerId(req.learnerId()).activityDate(LocalDate.now()).build());
        act.setQuizTakenCount(act.getQuizTakenCount() + 1);
        learnerRepo.save(act);

        int xpAmount = req.passed() ? XP_QUIZ_PASS : XP_QUIZ_FAIL;
        awardXp(req.learnerId(), xpAmount, "quiz_attempt", req.quizId());
        checkAndAwardAchievements(req.learnerId());
        return attempt;
    }

    @Transactional
    public XpTransaction ingestXpEarn(XpEarnEventRequest req) {
        XpTransaction xp = awardXp(req.learnerId(), req.amount(), req.reason(), req.referenceId());
        checkAndAwardAchievements(req.learnerId());
        return xp;
    }
}
