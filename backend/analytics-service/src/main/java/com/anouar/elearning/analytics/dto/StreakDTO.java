package com.anouar.elearning.analytics.dto;

public record StreakDTO(
        int currentStreak,
        int longestStreak,
        String lastActivityDate,
        boolean activeToday) {}
