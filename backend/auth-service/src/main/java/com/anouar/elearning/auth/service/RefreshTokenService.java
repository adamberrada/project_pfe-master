package com.anouar.elearning.auth.service;

import com.anouar.elearning.auth.entity.RefreshToken;
import com.anouar.elearning.auth.repository.RefreshTokenRepository;
import com.anouar.elearning.auth.repository.UserRepository;
import com.anouar.elearning.auth.security.JwtUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;
    private final JwtUtils jwtUtils;

    @Value("${elearning.jwt.refresh-expiration-ms:604800000}")
    private long refreshExpirationMs;

    @Transactional
    public RefreshToken create(String userId) {
        RefreshToken rt = RefreshToken.builder()
                .userId(userId)
                .token(UUID.randomUUID().toString())
                .expiresAt(Instant.now().plus(Duration.ofMillis(refreshExpirationMs)))
                .revoked(false)
                .build();
        return refreshTokenRepository.save(rt);
    }

    @Transactional
    public RotateResult rotate(String oldToken) {
        RefreshToken rt = refreshTokenRepository.findByToken(oldToken)
                .orElseThrow(() -> new RuntimeException("Invalid refresh token"));

        if (rt.isRevoked() || rt.getExpiresAt().isBefore(Instant.now())) {
            throw new RuntimeException("Refresh token expired or revoked");
        }

        rt.setRevoked(true);
        refreshTokenRepository.save(rt);

        RefreshToken newRt = create(rt.getUserId());
        String userEmail = userRepository.findById(rt.getUserId())
                .orElseThrow(() -> new RuntimeException("User not found"))
                .getEmail();

        String newJwt = jwtUtils.generateTokenFromUsername(userEmail);
        ResponseCookie jwtCookie = ResponseCookie.from("elearning-token", newJwt)
                .path("/")
                .maxAge(900)
                .httpOnly(true)
                .secure(false)
                .sameSite("Lax")
                .build();

        ResponseCookie refreshCookie = ResponseCookie.from("refresh_token", newRt.getToken())
                .path("/api/auth/refresh")
                .maxAge((int) (refreshExpirationMs / 1000))
                .httpOnly(true)
                .secure(false)
                .sameSite("Strict")
                .build();

        return new RotateResult(jwtCookie, refreshCookie);
    }

    @Transactional
    public void revokeAllForUser(String userId) {
        refreshTokenRepository.findAll().stream()
                .filter(rt -> rt.getUserId().equals(userId) && !rt.isRevoked())
                .forEach(rt -> {
                    rt.setRevoked(true);
                    refreshTokenRepository.save(rt);
                });
    }

    public record RotateResult(ResponseCookie jwtCookie, ResponseCookie refreshCookie) {}
}
