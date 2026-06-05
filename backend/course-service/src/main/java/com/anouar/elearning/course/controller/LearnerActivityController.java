package com.anouar.elearning.course.controller;

import com.anouar.elearning.course.dto.ActivityHeatmapEntry;
import com.anouar.elearning.course.dto.ApiResponse;
import com.anouar.elearning.course.repository.CourseEnrollmentRepository;
import com.anouar.elearning.course.repository.LessonProgressRepository;
import com.anouar.elearning.course.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@RestController
@RequiredArgsConstructor
public class LearnerActivityController {

    private final LessonProgressRepository lessonProgressRepository;
    private final CourseEnrollmentRepository courseEnrollmentRepository;

    @GetMapping("/api/learner/activity/heatmap")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<ApiResponse<List<ActivityHeatmapEntry>>> getLearnerHeatmap(
            @RequestParam(defaultValue = "last12months") String period) {
        String learnerId = SecurityUtils.currentUser().id();
        List<ActivityHeatmapEntry> entries = buildHeatmap(learnerId, null, period,
                (start, end) -> {
                    List<Object[]> lessons = lessonProgressRepository.countCompletedByLearnerAndDateBetween(learnerId, start, end);
                    List<Object[]> enrollments = courseEnrollmentRepository.countByLearnerAndDateBetween(learnerId, start, end);
                    return mergeResults(lessons, enrollments);
                });
        return ResponseEntity.ok(ApiResponse.success("Learner activity heatmap retrieved successfully", entries));
    }

    @GetMapping("/api/teacher/activity/heatmap")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<List<ActivityHeatmapEntry>>> getTeacherHeatmap(
            @RequestParam(defaultValue = "last12months") String period) {
        String teacherId = SecurityUtils.currentUser().id();
        List<ActivityHeatmapEntry> entries = buildHeatmap(null, teacherId, period,
                (start, end) -> {
                    List<Object[]> lessons = lessonProgressRepository.countCompletedByInstructorAndDateBetween(teacherId, start, end);
                    List<Object[]> enrollments = courseEnrollmentRepository.countByInstructorAndDateBetween(teacherId, start, end);
                    return mergeResults(lessons, enrollments);
                });
        return ResponseEntity.ok(ApiResponse.success("Teacher activity heatmap retrieved successfully", entries));
    }

    @GetMapping("/api/admin/activity/heatmap")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<ActivityHeatmapEntry>>> getAdminHeatmap(
            @RequestParam(defaultValue = "last12months") String period) {
        List<ActivityHeatmapEntry> entries = buildHeatmap(null, null, period,
                (start, end) -> {
                    List<Object[]> lessons = lessonProgressRepository.countCompletedAllAndDateBetween(start, end);
                    List<Object[]> enrollments = courseEnrollmentRepository.countByDateBetween(start, end);
                    return mergeResults(lessons, enrollments);
                });
        return ResponseEntity.ok(ApiResponse.success("Admin activity heatmap retrieved successfully", entries));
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

    private List<Object[]> mergeResults(List<Object[]>... results) {
        Map<LocalDate, Long> merged = new HashMap<>();
        for (List<Object[]> list : results) {
            for (Object[] row : list) {
                LocalDate date = ((java.sql.Date) row[0]).toLocalDate();
                long count = ((Number) row[1]).longValue();
                merged.merge(date, count, Long::sum);
            }
        }
        return merged.entrySet().stream()
                .map(e -> new Object[]{java.sql.Date.valueOf(e.getKey()), e.getValue()})
                .collect(Collectors.toList());
    }

    @FunctionalInterface
    private interface DateRangeQuery {
        List<Object[]> execute(LocalDateTime start, LocalDateTime end);
    }
}
