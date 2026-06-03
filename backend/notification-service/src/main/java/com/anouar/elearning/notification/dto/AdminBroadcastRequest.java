package com.anouar.elearning.notification.dto;

import com.anouar.elearning.notification.entity.NotificationAudience;
import com.anouar.elearning.notification.entity.NotificationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record AdminBroadcastRequest(
        @NotBlank String title,
        @NotBlank String message,
        @NotNull NotificationType type,
        @NotNull NotificationAudience audience
) {}
