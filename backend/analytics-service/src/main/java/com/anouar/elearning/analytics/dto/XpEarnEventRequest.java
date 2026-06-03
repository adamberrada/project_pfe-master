package com.anouar.elearning.analytics.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

public record XpEarnEventRequest(
        @NotBlank String learnerId,
        @Positive int amount,
        @NotBlank String reason,
        String referenceId) {}
