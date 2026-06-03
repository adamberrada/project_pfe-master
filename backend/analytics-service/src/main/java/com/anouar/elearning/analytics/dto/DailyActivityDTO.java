package com.anouar.elearning.analytics.dto;

public record DailyActivityDTO(
        String date,
        int minutesSpent,
        int lessonsCompleted,
        int quizzesTaken,
        int xpEarned) {}
