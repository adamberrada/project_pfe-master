package com.anouar.elearning.notification.dto;

import com.anouar.elearning.notification.entity.NotificationAudience;
import com.anouar.elearning.notification.entity.NotificationType;
import java.time.Instant;

public record AdminBroadcastResponse(
        String id,
        String title,
        String message,
        NotificationType type,
        NotificationAudience audience,
        int recipients,
        Instant createdAt
) {}
