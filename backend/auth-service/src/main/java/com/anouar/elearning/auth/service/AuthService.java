package com.anouar.elearning.auth.service;

import com.anouar.elearning.auth.dto.LoginRequest;
import com.anouar.elearning.auth.dto.RegisterRequest;
import com.anouar.elearning.auth.dto.UserResponse;
import com.anouar.elearning.auth.entity.AccountStatus;
import com.anouar.elearning.auth.entity.ERole;
import com.anouar.elearning.auth.entity.User;
import com.anouar.elearning.auth.exception.InvalidCredentialsException;
import com.anouar.elearning.auth.exception.UserAlreadyExistsException;
import com.anouar.elearning.auth.repository.UserRepository;
import com.anouar.elearning.auth.security.JwtUtils;
import com.anouar.elearning.auth.util.RoleMapper;
import com.anouar.elearning.auth.util.UserMapper;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;
    private final RefreshTokenService refreshTokenService;
    private final RestTemplate restTemplate;

    @Value("${elearning.notification-service.url}")
    private String notificationServiceUrl;

    @Transactional
    public AuthResponse registerUser(RegisterRequest registerRequest) {
        String email = registerRequest.getEmail().trim().toLowerCase();
        registerRequest.setEmail(email);

        if (userRepository.findByEmail(email).isPresent()) {
            throw new UserAlreadyExistsException("Error: Email is already in use!");
        }

        String firstname = normalizeNamePart(registerRequest.getFirstname());
        String lastname = normalizeNamePart(registerRequest.getLastname());
        if ((firstname == null || lastname == null) && registerRequest.getName() != null) {
            String[] parts = registerRequest.getName().trim().split("\\s+", 2);
            firstname = firstname != null ? firstname : normalizeNamePart(parts[0]);
            lastname = lastname != null ? lastname : (parts.length > 1 ? normalizeNamePart(parts[1]) : "");
        }
        if (firstname == null) {
            throw new IllegalArgumentException("Name is required");
        }
        if (lastname == null) {
            lastname = "";
        }

        ERole role = RoleMapper.fromFrontendRole(registerRequest.getRole());
        AccountStatus status = role == ERole.ROLE_INSTRUCTOR ? AccountStatus.PENDING : AccountStatus.ACTIVE;

        User user = User.builder()
                .firstname(firstname)
                .lastname(lastname)
                .email(registerRequest.getEmail())
                .password(passwordEncoder.encode(registerRequest.getPassword()))
                .role(role)
                .status(status)
                .build();

        userRepository.save(user);

        try {
            restTemplate.postForEntity(
                notificationServiceUrl + "/api/notifications/email/welcome",
                Map.of("email", user.getEmail(), "name", user.getFirstname() + " " + user.getLastname()),
                Void.class
            );
        } catch (Exception e) {
            log.warn("Failed to send welcome email to {}: {}", user.getEmail(), e.getMessage());
        }

        UserDetails userDetails = org.springframework.security.core.userdetails.User.builder()
                .username(user.getEmail())
                .password(user.getPassword())
                .roles(RoleMapper.toSpringAuthority(user.getRole()).replace("ROLE_", ""))
                .build();

        ResponseCookie jwtCookie = jwtUtils.generateJwtCookie(userDetails);
        String token = jwtUtils.generateTokenForUser(user);
        UserResponse userResponse = UserMapper.toResponse(user, token);

        String refreshToken = refreshTokenService.create(user.getId()).getToken();

        return new AuthResponse(userResponse, jwtCookie, refreshToken);
    }

    private String normalizeNamePart(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    public AuthResponse login(LoginRequest loginRequest) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(loginRequest.getEmail(), loginRequest.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);

        UserDetails userDetails = (UserDetails) authentication.getPrincipal();
        ResponseCookie jwtCookie = jwtUtils.generateJwtCookie(userDetails);

        User user = userRepository.findByEmail(userDetails.getUsername()).orElseThrow();

        String token = jwtUtils.generateTokenForUser(user);
        UserResponse userResponse = UserMapper.toResponse(user, token);

        String refreshToken = refreshTokenService.create(user.getId()).getToken();

        return new AuthResponse(userResponse, jwtCookie, refreshToken);
    }

    public UserResponse getCurrentUser(String email) {
        User user = userRepository.findByEmail(email).orElseThrow();
        return UserMapper.toResponse(user);
    }

    public record AuthResponse(UserResponse userResponse, ResponseCookie jwtCookie, String refreshToken) {

        public AuthResponse(UserResponse userResponse, ResponseCookie jwtCookie) {
            this(userResponse, jwtCookie, null);
        }
    }
}
