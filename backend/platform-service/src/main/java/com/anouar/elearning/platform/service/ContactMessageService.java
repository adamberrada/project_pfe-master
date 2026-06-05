package com.anouar.elearning.platform.service;

import com.anouar.elearning.platform.dto.ContactMessageDTO;
import com.anouar.elearning.platform.dto.ContactRequestDTO;
import com.anouar.elearning.platform.entity.ContactMessage;
import com.anouar.elearning.platform.entity.ContactStatus;
import com.anouar.elearning.platform.exception.ResourceNotFoundException;
import com.anouar.elearning.platform.repository.ContactMessageRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

@Slf4j
@Service
@Transactional
public class ContactMessageService {

    private final ContactMessageRepository contactMessageRepository;
    private final RestClient authServiceRestClient;
    private final RestClient notificationServiceRestClient;

    public ContactMessageService(ContactMessageRepository contactMessageRepository,
                                 RestClient authServiceRestClient,
                                 RestClient notificationServiceRestClient) {
        this.contactMessageRepository = contactMessageRepository;
        this.authServiceRestClient = authServiceRestClient;
        this.notificationServiceRestClient = notificationServiceRestClient;
    }

    public ContactMessageDTO submit(ContactRequestDTO request) {
        ContactMessage message = ContactMessage.builder()
                .senderName(request.senderName())
                .senderEmail(request.senderEmail())
                .subject(request.subject())
                .message(request.message())
                .status(ContactStatus.PENDING)
                .build();
        ContactMessageDTO dto = toDto(contactMessageRepository.save(message));
        notifyAdminsNewContactMessage(request.senderName(), request.subject());
        return dto;
    }

    @Transactional(readOnly = true)
    public List<ContactMessageDTO> findAll(ContactStatus status) {
        List<ContactMessage> messages = status == null
                ? contactMessageRepository.findAllByOrderByCreatedAtDesc()
                : contactMessageRepository.findByStatusOrderByCreatedAtDesc(status);
        return messages.stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<ContactMessageDTO> findByEmail(String email) {
        return contactMessageRepository.findBySenderEmailOrderByCreatedAtDesc(email)
                .stream().map(this::toDto).toList();
    }

    public ContactMessageDTO resolve(Long id, String adminNotes) {
        ContactMessage message = contactMessageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contact message not found with id: " + id));
        message.setStatus(ContactStatus.RESOLVED);
        message.setAdminNotes(adminNotes);
        message.setResolvedAt(LocalDateTime.now());
        return toDto(message);
    }

    public ContactMessageDTO reply(Long id, String adminReplyMessage) {
        ContactMessage message = contactMessageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contact message not found with id: " + id));

        String recipientId = lookupUserIdByEmail(message.getSenderEmail());
        if (recipientId != null) {
            sendNotification(recipientId, message.getSubject(), adminReplyMessage);
        } else {
            log.warn("User with email {} not found, reply will not be delivered as notification", message.getSenderEmail());
        }

        message.setStatus(ContactStatus.RESOLVED);
        message.setAdminNotes(adminReplyMessage);
        message.setResolvedAt(LocalDateTime.now());
        return toDto(contactMessageRepository.save(message));
    }

    private String lookupUserIdByEmail(String email) {
        try {
            Map<String, Object> response = authServiceRestClient.get()
                    .uri("/api/internal/users/by-email?email={email}", email)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});

            if (response != null && Boolean.TRUE.equals(response.get("success"))) {
                Map<String, Object> data = (Map<String, Object>) response.get("data");
                if (data != null) {
                    return (String) data.get("id");
                }
            }
            return null;
        } catch (Exception e) {
            log.error("Failed to look up user by email {}: {}", email, e.getMessage());
            return null;
        }
    }

    private void notifyAdminsNewContactMessage(String senderName, String subject) {
        try {
            List<String> adminIds = lookupAdminUserIds();
            for (String adminId : adminIds) {
                sendNotification(adminId, "Nouveau message de contact",
                        senderName + " a envoyé un message : \"" + subject + "\"");
            }
        } catch (Exception e) {
            log.error("Failed to notify admins about new contact message: {}", e.getMessage());
        }
    }

    private List<String> lookupAdminUserIds() {
        try {
            Map<String, Object> response = authServiceRestClient.get()
                    .uri("/api/internal/users/by-role?role=ADMIN")
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});

            if (response != null && Boolean.TRUE.equals(response.get("success"))) {
                Object rawData = response.get("data");
                if (rawData instanceof List<?> list) {
                    return list.stream()
                            .filter(obj -> obj instanceof Map)
                            .map(obj -> (Map<?, ?>) obj)
                            .map(m -> String.valueOf(m.get("id")))
                            .filter(id -> id != null && !id.isBlank() && !"null".equals(id))
                            .toList();
                }
            }
        } catch (Exception e) {
            log.error("Failed to fetch admin user IDs: {}", e.getMessage());
        }
        return List.of();
    }

    private void sendNotification(String recipientId, String subject, String replyMessage) {
        try {
            Map<String, Object> body = Map.of(
                    "recipientId", recipientId,
                    "title", "Re: " + subject,
                    "message", replyMessage,
                    "type", "INFO"
            );
            Map<String, Object> response = notificationServiceRestClient.post()
                    .uri("/api/internal/notifications/send")
                    .body(body)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});

            if (response != null && Boolean.TRUE.equals(response.get("success"))) {
                log.info("Reply notification sent to user {}", recipientId);
            } else {
                log.warn("Failed to send reply notification: {}", response);
            }
        } catch (Exception e) {
            log.error("Failed to send reply notification to {}: {}", recipientId, e.getMessage());
        }
    }

    private ContactMessageDTO toDto(ContactMessage message) {
        return new ContactMessageDTO(
                message.getId(),
                message.getSenderName(),
                message.getSenderEmail(),
                message.getSubject(),
                message.getMessage(),
                message.getStatus(),
                message.getAdminNotes(),
                message.getCreatedAt(),
                message.getResolvedAt()
        );
    }
}
