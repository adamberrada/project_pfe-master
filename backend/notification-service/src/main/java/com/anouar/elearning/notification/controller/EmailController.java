package com.anouar.elearning.notification.controller;

import com.anouar.elearning.notification.service.EmailService;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications/email")
public class EmailController {
    private final EmailService emailService;

    public EmailController(EmailService emailService) {
        this.emailService = emailService;
    }

    @PostMapping("/send-test")
    public ResponseEntity<Void> sendTest(@RequestBody Map<String, String> body) {
        emailService.sendHtmlEmail(body.get("to"), "Test Email", "<h1>Test</h1><p>This is a test email.</p>");
        return ResponseEntity.ok().build();
    }

    @PostMapping("/welcome")
    public ResponseEntity<Void> sendWelcome(@RequestBody Map<String, String> body) {
        emailService.sendWelcomeEmail(body.get("email"), body.get("name"));
        return ResponseEntity.ok().build();
    }

    @PostMapping("/verify")
    public ResponseEntity<Void> sendVerification(@RequestBody Map<String, String> body) {
        emailService.sendVerificationEmail(body.get("email"), body.get("token"));
        return ResponseEntity.ok().build();
    }

    @PostMapping("/password-reset")
    public ResponseEntity<Void> sendPasswordReset(@RequestBody Map<String, String> body) {
        emailService.sendPasswordResetEmail(body.get("email"), body.get("token"));
        return ResponseEntity.ok().build();
    }
}
