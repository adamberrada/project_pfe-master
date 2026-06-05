package com.anouar.elearning.auth.controller;

import com.anouar.elearning.auth.dto.*;
import com.anouar.elearning.auth.repository.UserRepository;
import com.anouar.elearning.auth.security.JwtUtils;
import com.anouar.elearning.auth.service.AuthService;
import com.anouar.elearning.auth.service.RefreshTokenService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final JwtUtils jwtUtils;
    private final RefreshTokenService refreshTokenService;
    private final UserRepository userRepository;

    @PostMapping("/register")
    public ResponseEntity<UserResponse> registerUser(@Valid @RequestBody RegisterRequest registerRequest) {
        AuthService.AuthResponse authResponse = authService.registerUser(registerRequest);

        ResponseCookie refreshCookie = authResponse.refreshToken() != null
                ? buildRefreshCookie(authResponse.refreshToken())
                : null;

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, authResponse.jwtCookie().toString())
                .header(refreshCookie != null ? HttpHeaders.SET_COOKIE : null, refreshCookie != null ? refreshCookie.toString() : null)
                .body(authResponse.userResponse());
    }

    @PostMapping("/login")
    public ResponseEntity<UserResponse> authenticateUser(@Valid @RequestBody LoginRequest loginRequest) {
        AuthService.AuthResponse authResponse = authService.login(loginRequest);

        ResponseCookie refreshCookie = authResponse.refreshToken() != null
                ? buildRefreshCookie(authResponse.refreshToken())
                : null;

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, authResponse.jwtCookie().toString())
                .header(refreshCookie != null ? HttpHeaders.SET_COOKIE : null, refreshCookie != null ? refreshCookie.toString() : null)
                .body(authResponse.userResponse());
    }

    @PostMapping("/refresh")
    public ResponseEntity<Void> refreshToken(HttpServletRequest request) {
        String oldRefreshToken = null;
        if (request.getCookies() != null) {
            oldRefreshToken = Arrays.stream(request.getCookies())
                    .filter(c -> "refresh_token".equals(c.getName()))
                    .map(Cookie::getValue)
                    .findFirst()
                    .orElse(null);
        }
        if (oldRefreshToken == null) {
            return ResponseEntity.badRequest().build();
        }

        RefreshTokenService.RotateResult result = refreshTokenService.rotate(oldRefreshToken);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, result.jwtCookie().toString())
                .header(HttpHeaders.SET_COOKIE, result.refreshCookie().toString())
                .build();
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logoutUser(Authentication authentication) {
        if (authentication != null && authentication.getName() != null) {
            userRepository.findByEmail(authentication.getName()).ifPresent(
                    user -> refreshTokenService.revokeAllForUser(user.getId()));
        }

        ResponseCookie cleanJwt = jwtUtils.getCleanJwtCookie();
        ResponseCookie cleanRefresh = ResponseCookie.from("refresh_token", null)
                .path("/api/auth/refresh")
                .maxAge(0)
                .httpOnly(true)
                .build();

        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, cleanJwt.toString())
                .header(HttpHeaders.SET_COOKIE, cleanRefresh.toString())
                .build();
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> currentUser(Authentication authentication) {
        return ResponseEntity.ok(authService.getCurrentUser(authentication.getName()));
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> checkStatus() {
        return ResponseEntity.ok(Map.of("status", "UP"));
    }

    private ResponseCookie buildRefreshCookie(String token) {
        return ResponseCookie.from("refresh_token", token)
                .path("/api/auth/refresh")
                .maxAge(7 * 24 * 3600)
                .httpOnly(true)
                .secure(false)
                .sameSite("Strict")
                .build();
    }
}
