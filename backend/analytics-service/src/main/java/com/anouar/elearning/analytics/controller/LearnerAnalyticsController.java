package com.anouar.elearning.analytics.controller;

import com.anouar.elearning.analytics.dto.*;
import com.anouar.elearning.analytics.service.AnalyticsService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/analytics/learner")
@RequiredArgsConstructor
public class LearnerAnalyticsController {
    private final AnalyticsService service;

    @GetMapping("/dashboard")
    public ApiResponse<LearnerDashboardDTO> dashboard(Authentication auth) {
        return ApiResponse.<LearnerDashboardDTO>builder().success(true).message("Learner dashboard generated")
                .data(service.learnerDashboard(auth.getName())).build();
    }

    @GetMapping("/overview")
    public ApiResponse<LearnerOverviewDTO> overview(Authentication auth) {
        return ApiResponse.<LearnerOverviewDTO>builder().success(true).message("Learner overview generated")
                .data(service.learnerOverview(auth.getName())).build();
    }

    @GetMapping("/activity")
    public ApiResponse<List<DailyActivityDTO>> activity(
            Authentication auth,
            @RequestParam(defaultValue = "30") int days) {
        return ApiResponse.<List<DailyActivityDTO>>builder().success(true).message("Activity data generated")
                .data(service.learnerActivity(auth.getName(), Math.min(days, 365))).build();
    }

    @GetMapping("/quiz-history")
    public ApiResponse<List<QuizAttemptDTO>> quizHistory(
            Authentication auth,
            @RequestParam(defaultValue = "90") int days,
            @RequestParam(defaultValue = "50") int limit) {
        return ApiResponse.<List<QuizAttemptDTO>>builder().success(true).message("Quiz history generated")
                .data(service.learnerQuizHistory(auth.getName(), Math.min(days, 365), Math.min(limit, 200))).build();
    }

    @GetMapping("/streak")
    public ApiResponse<StreakDTO> streak(Authentication auth) {
        return ApiResponse.<StreakDTO>builder().success(true).message("Streak data generated")
                .data(service.learnerStreak(auth.getName())).build();
    }

    @GetMapping("/xp-history")
    public ApiResponse<List<XpHistoryDTO>> xpHistory(
            Authentication auth,
            @RequestParam(defaultValue = "30") int days) {
        return ApiResponse.<List<XpHistoryDTO>>builder().success(true).message("XP history generated")
                .data(service.learnerXpHistory(auth.getName(), Math.min(days, 365))).build();
    }

    @GetMapping("/achievements")
    public ApiResponse<List<AchievementDTO>> achievements(Authentication auth) {
        return ApiResponse.<List<AchievementDTO>>builder().success(true).message("Achievements generated")
                .data(service.learnerAchievements(auth.getName())).build();
    }
}
