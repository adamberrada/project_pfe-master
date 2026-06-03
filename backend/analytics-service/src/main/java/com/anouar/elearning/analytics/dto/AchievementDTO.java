package com.anouar.elearning.analytics.dto;

public record AchievementDTO(
        Long id,
        String code,
        String label,
        String description,
        String iconUrl,
        String earnedAt) {}
