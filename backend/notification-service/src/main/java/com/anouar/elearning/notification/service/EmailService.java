package com.anouar.elearning.notification.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class EmailService {
    private final JavaMailSender mailSender;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendHtmlEmail(String to, String subject, String html) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
        } catch (MessagingException e) {
            throw new RuntimeException("Failed to send email", e);
        }
    }

    public void sendVerificationEmail(String to, String token) {
        String url = "http://localhost:3000/verify-email?token=" + token;
        String html = """
            <html><body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px">
            <h2 style="color:#4f46e5">Welcome to E-Learning Platform!</h2>
            <p>Please verify your email address by clicking the button below:</p>
            <a href="%s" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:6px;margin:16px 0">Verify Email</a>
            <p style="color:#6b7280;font-size:14px">If you didn't create an account, ignore this email.</p>
            </body></html>
        """.formatted(url);
        sendHtmlEmail(to, "Verify your email - E-Learning Platform", html);
    }

    public void sendWelcomeEmail(String to, String name) {
        String html = """
            <html><body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px">
            <h2 style="color:#4f46e5">Welcome, %s!</h2>
            <p>Your account has been created successfully. Start learning today!</p>
            <a href="http://localhost:3000/courses" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:6px;margin:16px 0">Browse Courses</a>
            </body></html>
        """.formatted(name);
        sendHtmlEmail(to, "Welcome to E-Learning Platform!", html);
    }

    public void sendPasswordResetEmail(String to, String token) {
        String url = "http://localhost:3000/reset-password?token=" + token;
        String html = """
            <html><body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px">
            <h2 style="color:#4f46e5">Reset Your Password</h2>
            <p>Click the button below to reset your password. This link expires in 1 hour.</p>
            <a href="%s" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:6px;margin:16px 0">Reset Password</a>
            <p style="color:#6b7280;font-size:14px">If you didn't request this, ignore this email.</p>
            </body></html>
        """.formatted(url);
        sendHtmlEmail(to, "Password Reset - E-Learning Platform", html);
    }
}
