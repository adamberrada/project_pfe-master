package com.anouar.elearning.course.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

@Service
@Slf4j
public class NotificationService {

    @Value("${elearning.auth.url:http://localhost:8081}")
    private String authServiceUrl;

    @Value("${elearning.notification.url:http://localhost:8084}")
    private String notificationServiceUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    public void notifyInstructorCourseUpdated(String instructorId, String courseTitle) {
        try {
            sendNotification(instructorId, "Cours mis à jour",
                    "Votre cours \"" + courseTitle + "\" a été mis à jour avec succès.");
        } catch (Exception e) {
            log.warn("Failed to send update notification: {}", e.getMessage());
        }
    }

    public void notifyAdminCourseSubmitted(String courseTitle, String teacherName) {
        try {
            List<String> adminIds = getAdminUserIds();
            if (adminIds.isEmpty()) {
                log.warn("No admin users found to notify");
                return;
            }
            for (String adminId : adminIds) {
                sendNotification(adminId, "Nouveau cours soumis",
                        teacherName + " a soumis le cours \"" + courseTitle + "\" pour validation.");
            }
            log.info("Notification sent to {} admins for course: {}", adminIds.size(), courseTitle);
        } catch (Exception e) {
            log.warn("Failed to send notification to admins: {}", e.getMessage());
        }
    }

    private List<String> getAdminUserIds() {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Void> request = new HttpEntity<>(headers);

            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    authServiceUrl + "/api/internal/users/by-role?role=ADMIN",
                    HttpMethod.GET,
                    request,
                    new ParameterizedTypeReference<>() {}
            );

            if (response.getBody() != null && response.getBody().get("data") instanceof List<?> list) {
                return list.stream()
                        .filter(obj -> obj instanceof Map)
                        .map(obj -> (Map<?, ?>) obj)
                        .map(m -> String.valueOf(m.get("id")))
                        .filter(id -> id != null && !id.isBlank() && !"null".equals(id))
                        .toList();
            }
        } catch (Exception e) {
            log.warn("Failed to fetch admin user IDs: {}", e.getMessage());
        }
        return List.of();
    }

    private void sendNotification(String recipientId, String title, String message) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            Map<String, Object> body = Map.of(
                    "recipientId", recipientId,
                    "title", title,
                    "message", message,
                    "type", "INFO"
            );

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            restTemplate.postForEntity(
                    notificationServiceUrl + "/api/internal/notifications/send",
                    request,
                    String.class
            );
        } catch (Exception e) {
            log.warn("Failed to send notification to {}: {}", recipientId, e.getMessage());
        }
    }
}
