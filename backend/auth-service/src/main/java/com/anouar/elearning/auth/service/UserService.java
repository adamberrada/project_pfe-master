package com.anouar.elearning.auth.service;

import com.anouar.elearning.auth.dto.*;
import com.anouar.elearning.auth.entity.AccountStatus;
import com.anouar.elearning.auth.entity.ERole;
import com.anouar.elearning.auth.entity.User;
import com.anouar.elearning.auth.exception.ResourceNotFoundException;
import com.anouar.elearning.auth.exception.UserAlreadyExistsException;
import com.anouar.elearning.auth.repository.UserRepository;
import com.anouar.elearning.auth.util.RoleMapper;
import com.anouar.elearning.auth.util.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private final Map<String, String> pendingEmailCodes = new ConcurrentHashMap<>();
    private final Map<String, String> pendingPhoneCodes = new ConcurrentHashMap<>();

    @Transactional
    public UserResponse updateProfile(String email, UpdateProfileRequest request) {
        User user = findByEmail(email);
        if (request.getName() != null) {
            UserMapper.applyName(user, request.getName());
        }
        if (request.getEmail() != null && !request.getEmail().equals(user.getEmail())) {
            if (userRepository.findByEmail(request.getEmail()).isPresent()) {
                throw new UserAlreadyExistsException("Email is already in use");
            }
            user.setEmail(request.getEmail());
            user.setEmailVerified(false);
        }
        if (request.getBio() != null) user.setBio(request.getBio());
        if (request.getAvatarUrl() != null) user.setAvatarUrl(request.getAvatarUrl());
        if (request.getPhone() != null) {
            user.setPhone(request.getPhone());
            user.setPhoneVerified(false);
        }
        return UserMapper.toResponse(userRepository.save(user));
    }

    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        User user = findByEmail(email);
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    public void requestEmailVerification(String email) {
        pendingEmailCodes.put(email, "123456");
    }

    public UserResponse confirmEmail(String email, String code) {
        String expected = pendingEmailCodes.get(email);
        if (expected == null || !expected.equals(code)) {
            throw new IllegalArgumentException("Invalid verification code");
        }
        User user = findByEmail(email);
        user.setEmailVerified(true);
        pendingEmailCodes.remove(email);
        return UserMapper.toResponse(userRepository.save(user));
    }

    public void requestPhoneVerification(String email, String phone) {
        User user = findByEmail(email);
        user.setPhone(phone);
        userRepository.save(user);
        pendingPhoneCodes.put(email, "654321");
    }

    public UserResponse confirmPhone(String email, String code) {
        String expected = pendingPhoneCodes.get(email);
        if (expected == null || !expected.equals(code)) {
            throw new IllegalArgumentException("Invalid verification code");
        }
        User user = findByEmail(email);
        user.setPhoneVerified(true);
        pendingPhoneCodes.remove(email);
        return UserMapper.toResponse(userRepository.save(user));
    }

    public UserResponse setLanguage(String email, String language) {
        User user = findByEmail(email);
        user.setLanguage(language);
        return UserMapper.toResponse(userRepository.save(user));
    }

    public UserResponse updateSocials(String email, SocialLinksDto socials) {
        User user = findByEmail(email);
        user.setSocials(UserMapper.toEmbeddable(socials));
        return UserMapper.toResponse(userRepository.save(user));
    }

    @Transactional
    public void deleteAccount(String email) {
        User user = findByEmail(email);
        userRepository.delete(user);
    }

    public List<UserResponse> listAllUsers() {
        return userRepository.findAll().stream().map(UserMapper::toResponse).toList();
    }

    public Page<UserResponse> listAllUsers(Pageable pageable) {
        return userRepository.findAll(pageable).map(UserMapper::toResponse);
    }

    @Transactional
    public UserResponse createUser(AdminCreateUserRequest request) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new UserAlreadyExistsException("Email is already in use");
        }
        var role = RoleMapper.fromFrontendRole(request.getRole());
        User user = User.builder()
                .firstname(splitName(request.getName())[0])
                .lastname(splitName(request.getName())[1])
                .email(request.getEmail())
                .password(passwordEncoder.encode(
                        request.getPassword() != null && !request.getPassword().isBlank()
                                ? request.getPassword()
                                : "ChangeMe123!"
                ))
                .role(role)
                .status(role == com.anouar.elearning.auth.entity.ERole.ROLE_INSTRUCTOR
                        ? AccountStatus.PENDING
                        : AccountStatus.ACTIVE)
                .build();
        return UserMapper.toResponse(userRepository.save(user));
    }

    @Cacheable(value = "users", key = "#id")
    public UserResponse getUserById(String id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return UserMapper.toResponse(user);
    }

    @CacheEvict(value = "users", key = "#id")
    public UserResponse updateUser(String id, AdminUpdateUserRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (request.getName() != null) {
            UserMapper.applyName(user, request.getName());
        }
        if (request.getEmail() != null) {
            user.setEmail(request.getEmail());
        }
        if (request.getRole() != null) {
            user.setRole(RoleMapper.fromFrontendRole(request.getRole()));
        }
        if (request.getStatus() != null) {
            user.setStatus(request.getStatus());
        }
        return UserMapper.toResponse(userRepository.save(user));
    }

    @CacheEvict(value = "users", key = "#id")
    @Transactional
    public void deleteUser(String id) {
        if (!userRepository.existsById(id)) {
            throw new ResourceNotFoundException("User not found");
        }
        userRepository.deleteById(id);
    }

    @CacheEvict(value = "users", key = "#id")
    @Transactional
    public void validateTeacher(String id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setStatus(AccountStatus.ACTIVE);
        userRepository.save(user);
    }

    public UserStatsResponse getUserStats() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime monthStart = now.withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0).withNano(0);
        long totalUsers = userRepository.count();
        long newUsersThisMonth = userRepository.countByCreatedAtAfter(monthStart);

        ERole[] roles = { ERole.ROLE_STUDENT, ERole.ROLE_INSTRUCTOR, ERole.ROLE_ADMIN };
        String[] frontendRoles = { "Apprenants", "Enseignants", "Administrateurs" };
        List<UserStatsResponse.RoleCount> usersByRole = new ArrayList<>();
        for (int i = 0; i < roles.length; i++) {
            usersByRole.add(new UserStatsResponse.RoleCount(frontendRoles[i], userRepository.countByRole(roles[i])));
        }

        List<UserStatsResponse.MonthlyGrowth> userGrowth = new ArrayList<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM", Locale.FRENCH);
        for (int i = 5; i >= 0; i--) {
            LocalDateTime monthEnd = now.minusMonths(i).withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0).withNano(0);
            LocalDateTime nextMonth = monthEnd.plusMonths(1);
            long count = userRepository.countByCreatedAtBetween(monthEnd, nextMonth);
            userGrowth.add(new UserStatsResponse.MonthlyGrowth(
                    monthEnd.format(fmt).substring(0, 1).toUpperCase() + monthEnd.format(fmt).substring(1),
                    count));
        }

        return new UserStatsResponse(totalUsers, newUsersThisMonth, usersByRole, userGrowth);
    }

    private User findByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private String[] splitName(String name) {
        if (name == null || name.isBlank()) {
            return new String[] { "User", "" };
        }
        String[] parts = name.trim().split("\\s+", 2);
        return new String[] { parts[0], parts.length > 1 ? parts[1] : "" };
    }
}
