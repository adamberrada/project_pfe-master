package com.anouar.elearning.notification.service;

import com.anouar.elearning.notification.dto.AdminBroadcastRequest;
import com.anouar.elearning.notification.dto.AdminBroadcastResponse;
import com.anouar.elearning.notification.entity.AdminBroadcast;
import com.anouar.elearning.notification.entity.Notification;
import com.anouar.elearning.notification.entity.NotificationAudience;
import com.anouar.elearning.notification.entity.NotificationStatus;
import com.anouar.elearning.notification.entity.NotificationType;
import com.anouar.elearning.notification.exception.NotFoundException;
import com.anouar.elearning.notification.repository.AdminBroadcastRepository;
import com.anouar.elearning.notification.repository.NotificationRepository;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Slf4j
@Service
@RequiredArgsConstructor
public class AdminBroadcastService {

    private final AdminBroadcastRepository repository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;
    private final RestClient authServiceRestClient;

    public List<AdminBroadcastResponse> listAll() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    public AdminBroadcastResponse create(AdminBroadcastRequest request) {
        AdminBroadcast saved = repository.save(AdminBroadcast.builder()
                .title(request.title())
                .message(request.message())
                .type(request.type())
                .audience(request.audience())
                .createdAt(Instant.now())
                .build());

        fanOutNotifications(request);
        return toResponse(saved);
    }

    private void fanOutNotifications(AdminBroadcastRequest request) {
        List<String> userIds = fetchUserIdsForAudience(request.audience());
        if (userIds.isEmpty()) {
            log.error("Broadcast '{}' aborted: no user IDs returned from auth-service", request.title());
            throw new RuntimeException("Impossible de diffuser la notification : aucun utilisateur trouvé. Vérifiez que le auth-service est bien démarré.");
        }

        List<Notification> notifications = userIds.stream()
                .map(userId -> Notification.builder()
                        .recipientId(userId)
                        .title(request.title())
                        .message(request.message())
                        .status(NotificationStatus.UNREAD)
                        .type(request.type() != null ? request.type() : NotificationType.INFO)
                        .createdAt(Instant.now())
                        .build())
                .toList();

        notificationRepository.saveAll(notifications);
        notifications.forEach(notificationService::pushRealtime);
        log.info("Broadcast '{}' fanned out to {} users", request.title(), notifications.size());
    }

    private List<String> fetchUserIdsForAudience(NotificationAudience audience) {
        List<String> ids = fetchUserIdsForAudienceFromAuth(audience);
        if (ids.isEmpty()) {
            log.warn("fetchUserIdsForAudience returned 0 users for audience={}", audience);
        }
        return ids;
    }

    public AdminBroadcastResponse update(Long id, AdminBroadcastRequest request) {
        AdminBroadcast broadcast = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Admin notification not found"));
        broadcast.setTitle(request.title());
        broadcast.setMessage(request.message());
        broadcast.setType(request.type());
        broadcast.setAudience(request.audience());
        return toResponse(repository.save(broadcast));
    }

    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new NotFoundException("Admin notification not found");
        }
        repository.deleteById(id);
    }

    private AdminBroadcastResponse toResponse(AdminBroadcast broadcast) {
        return new AdminBroadcastResponse(
                String.valueOf(broadcast.getId()),
                broadcast.getTitle(),
                broadcast.getMessage(),
                broadcast.getType(),
                broadcast.getAudience(),
                estimateRecipients(broadcast.getAudience()),
                broadcast.getCreatedAt()
        );
    }

    public int countRecipients(NotificationAudience audience) {
        try {
            List<String> ids = fetchUserIdsForAudienceFromAuth(audience);
            return ids.size();
        } catch (Exception e) {
            log.warn("Could not count recipients, returning 0: {}", e.getMessage());
            return 0;
        }
    }

    private List<String> fetchUserIdsForAudienceFromAuth(NotificationAudience audience) {
        if (audience == NotificationAudience.ALL) {
            Map<String, Object> response = authServiceRestClient.get()
                    .uri("/api/internal/users/ids")
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});
            if (response != null && Boolean.TRUE.equals(response.get("success"))) {
                List<?> data = (List<?>) response.get("data");
                return data != null ? data.stream().map(Object::toString).toList() : List.of();
            }
            return List.of();
        }
        String roleParam = switch (audience) {
            case LEARNER -> "LEARNER";
            case TEACHER -> "TEACHER";
            case SUBADMIN -> "SUBADMIN";
            default -> throw new IllegalArgumentException("Unknown audience: " + audience);
        };
        Map<String, Object> response = authServiceRestClient.get()
                .uri("/api/internal/users/by-role?role=" + roleParam)
                .retrieve()
                .body(new ParameterizedTypeReference<Map<String, Object>>() {});
        if (response != null && Boolean.TRUE.equals(response.get("success"))) {
            List<?> dataList = (List<?>) response.get("data");
            if (dataList != null) {
                return dataList.stream()
                        .map(obj -> ((Map<String, String>) obj).get("id"))
                        .filter(Objects::nonNull)
                        .toList();
            }
        }
        return List.of();
    }

    private int estimateRecipients(NotificationAudience audience) {
        return switch (audience) {
            case LEARNER -> 4800;
            case TEACHER -> 600;
            case SUBADMIN -> 20;
            default -> 5420;
        };
    }
}
