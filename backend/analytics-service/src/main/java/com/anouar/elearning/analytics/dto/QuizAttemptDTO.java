package com.anouar.elearning.analytics.dto;

public record QuizAttemptDTO(
        Long id,
        String quizId,
        String quizTitle,
        String courseId,
        String courseTitle,
        double scorePercent,
        boolean passed,
        String attemptedAt) {}
