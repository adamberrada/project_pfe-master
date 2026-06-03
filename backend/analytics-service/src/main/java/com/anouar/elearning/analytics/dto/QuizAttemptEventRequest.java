package com.anouar.elearning.analytics.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record QuizAttemptEventRequest(
        @NotBlank String learnerId,
        @NotBlank String quizId,
        @NotBlank String quizTitle,
        @NotBlank String courseId,
        @NotBlank String courseTitle,
        @NotNull double scorePercent,
        boolean passed) {}
