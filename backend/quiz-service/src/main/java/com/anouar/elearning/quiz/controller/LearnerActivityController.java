package com.anouar.elearning.quiz.controller;

import com.anouar.elearning.quiz.dto.ActivityHeatmapEntry;
import com.anouar.elearning.quiz.dto.ApiResponse;
import com.anouar.elearning.quiz.dto.ScoreHistoryEntry;
import com.anouar.elearning.quiz.entity.QuizSubmission;
import com.anouar.elearning.quiz.repository.QuizSubmissionRepository;
import com.anouar.elearning.quiz.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequiredArgsConstructor
public class LearnerActivityController {

    private final QuizSubmissionRepository quizSubmissionRepository;

    @GetMapping("/api/learner/activity/quiz-heatmap")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<ApiResponse<List<ActivityHeatmapEntry>>> getLearnerQuizHeatmap(
            @RequestParam(defaultValue = "last12months") String period) {
        String learnerId = SecurityUtils.currentUser().id();
        List<ActivityHeatmapEntry> entries = buildHeatmap(learnerId, null, period,
                (start, end) -> quizSubmissionRepository.countByLearnerAndDateBetween(learnerId, start, end));
        return ResponseEntity.ok(ApiResponse.success("Learner quiz heatmap retrieved successfully", entries));
    }

    @GetMapping("/api/teacher/activity/quiz-heatmap")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<List<ActivityHeatmapEntry>>> getTeacherQuizHeatmap(
            @RequestParam(defaultValue = "last12months") String period) {
        String teacherId = SecurityUtils.currentUser().id();
        List<ActivityHeatmapEntry> entries = buildHeatmap(null, teacherId, period,
                (start, end) -> quizSubmissionRepository.countByTeacherAndDateBetween(teacherId, start, end));
        return ResponseEntity.ok(ApiResponse.success("Teacher quiz heatmap retrieved successfully", entries));
    }

    @GetMapping("/api/admin/activity/quiz-heatmap")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<ActivityHeatmapEntry>>> getAdminQuizHeatmap(
            @RequestParam(defaultValue = "last12months") String period) {
        List<ActivityHeatmapEntry> entries = buildHeatmap(null, null, period,
                (start, end) -> quizSubmissionRepository.countAllByDateBetween(start, end));
        return ResponseEntity.ok(ApiResponse.success("Admin quiz heatmap retrieved successfully", entries));
    }

    @GetMapping("/api/learner/quizzes/score-history")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<ApiResponse<List<ScoreHistoryEntry>>> getScoreHistory() {
        String learnerId = SecurityUtils.currentUser().id();
        List<QuizSubmission> submissions = quizSubmissionRepository.findByLearnerIdOrderBySubmittedAtAsc(learnerId);
        List<ScoreHistoryEntry> entries = submissions.stream()
                .map(s -> ScoreHistoryEntry.builder()
                        .id(s.getId())
                        .quizId(s.getQuiz().getId())
                        .quizTitle(s.getQuiz().getTitle())
                        .courseId(s.getQuiz().getCourseId())
                        .scoreObtained(s.getScoreObtained())
                        .maxScore(s.getMaxScore())
                        .percentage(s.getMaxScore() > 0 ? (s.getScoreObtained().doubleValue() / s.getMaxScore().doubleValue()) * 100.0 : 0.0)
                        .passed(s.isPassed())
                        .submittedAt(s.getSubmittedAt())
                        .build())
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success("Score history retrieved successfully", entries));
    }

    private List<ActivityHeatmapEntry> buildHeatmap(
            String learnerId, String teacherId, String period,
            DateRangeQuery query) {
        LocalDate today = LocalDate.now();
        LocalDate startDate;
        switch (period) {
            case "last6months":
                startDate = today.minusMonths(6);
                break;
            case "last3months":
                startDate = today.minusMonths(3);
                break;
            default:
                startDate = today.minusMonths(12);
        }

        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = today.atTime(LocalTime.MAX);

        List<Object[]> results = query.execute(start, end);
        Map<LocalDate, Long> dateCountMap = new HashMap<>();
        for (Object[] row : results) {
            LocalDate date = ((java.sql.Date) row[0]).toLocalDate();
            long count = ((Number) row[1]).longValue();
            dateCountMap.merge(date, count, Long::sum);
        }

        List<ActivityHeatmapEntry> entries = new ArrayList<>();
        for (LocalDate d = startDate; !d.isAfter(today); d = d.plusDays(1)) {
            entries.add(new ActivityHeatmapEntry(d.toString(), dateCountMap.getOrDefault(d, 0L)));
        }
        return entries;
    }

    @FunctionalInterface
    private interface DateRangeQuery {
        List<Object[]> execute(LocalDateTime start, LocalDateTime end);
    }
}
