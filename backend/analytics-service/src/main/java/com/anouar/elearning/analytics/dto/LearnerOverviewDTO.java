package com.anouar.elearning.analytics.dto;

import java.util.List;

public record LearnerOverviewDTO(
        String learnerId,
        long totalTimeSpentInMinutes,
        int totalLessonsCompleted,
        int totalQuizzesTaken,
        long totalXp,
        int level,
        int currentStreak,
        int longestStreak,
        double averageQuizScore,
        double bestQuizScore,
        String bestQuizTitle,
        int weeklyActivityCount,
        int achievementsUnlocked,
        List<DailyActivityDTO> recentActivity,
        List<QuizAttemptDTO> recentQuizzes,
        StreakDTO streak,
        List<AchievementDTO> achievements) {}
