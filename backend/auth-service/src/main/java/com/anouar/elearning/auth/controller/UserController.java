package com.anouar.elearning.auth.controller;

import com.anouar.elearning.auth.dto.*;
import com.anouar.elearning.auth.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateProfile(
            Authentication authentication,
            @RequestBody UpdateProfileRequest request
    ) {
        return ResponseEntity.ok(userService.updateProfile(authentication.getName(), request));
    }

    @DeleteMapping("/me")
    public ResponseEntity<Void> deleteAccount(Authentication authentication) {
        userService.deleteAccount(authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/me/password")
    public ResponseEntity<Void> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        userService.changePassword(authentication.getName(), request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/me/email/verification")
    public ResponseEntity<Void> requestEmailVerification(Authentication authentication) {
        userService.requestEmailVerification(authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/me/email/verification/confirm")
    public ResponseEntity<UserResponse> confirmEmail(
            Authentication authentication,
            @RequestBody VerificationCodeRequest request
    ) {
        return ResponseEntity.ok(userService.confirmEmail(authentication.getName(), request.getCode()));
    }

    @PostMapping("/me/phone/verification")
    public ResponseEntity<Void> requestPhoneVerification(
            Authentication authentication,
            @RequestBody PhoneVerificationRequest request
    ) {
        userService.requestPhoneVerification(authentication.getName(), request.getPhone());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/me/phone/verification/confirm")
    public ResponseEntity<UserResponse> confirmPhone(
            Authentication authentication,
            @RequestBody VerificationCodeRequest request
    ) {
        return ResponseEntity.ok(userService.confirmPhone(authentication.getName(), request.getCode()));
    }

    @PutMapping("/me/language")
    public ResponseEntity<UserResponse> setLanguage(
            Authentication authentication,
            @RequestBody LanguageRequest request
    ) {
        return ResponseEntity.ok(userService.setLanguage(authentication.getName(), request.getLanguage()));
    }

    @PutMapping("/me/socials")
    public ResponseEntity<UserResponse> updateSocials(
            Authentication authentication,
            @RequestBody SocialLinksDto socials
    ) {
        return ResponseEntity.ok(userService.updateSocials(authentication.getName(), socials));
    }
}
