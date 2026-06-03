package com.anouar.elearning.auth.controller;

import com.anouar.elearning.auth.entity.ERole;
import com.anouar.elearning.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/internal/users")
@RequiredArgsConstructor
public class InternalUserController {

    private final UserRepository userRepository;

    @GetMapping("/by-role")
    public ResponseEntity<Map<String, Object>> getUsersByRole(@RequestParam String role) {
        ERole erole;
        try {
            erole = ERole.valueOf(role.startsWith("ROLE_") ? role : "ROLE_" + role.toUpperCase());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "data", List.of()));
        }

        List<Map<String, String>> users = userRepository.findByRole(erole).stream()
                .map(u -> Map.of("id", u.getId(), "email", u.getEmail()))
                .toList();

        return ResponseEntity.ok(Map.of("success", true, "data", users));
    }

    @GetMapping("/ids")
    public ResponseEntity<Map<String, Object>> getAllUserIds() {
        List<String> ids = userRepository.findAll().stream()
                .map(u -> u.getId())
                .toList();
        return ResponseEntity.ok(Map.of("success", true, "data", ids));
    }

    @GetMapping("/by-email")
    public ResponseEntity<Map<String, Object>> getUserByEmail(@RequestParam String email) {
        return userRepository.findByEmail(email)
                .map(u -> ResponseEntity.<Map<String, Object>>ok(Map.of(
                        "success", true,
                        "data", Map.of("id", u.getId(), "email", u.getEmail(), "name", u.getFirstname() + " " + u.getLastname())
                )))
                .orElse(ResponseEntity.<Map<String, Object>>ok(Map.of(
                        "success", false, "data", null, "message", "User not found"
                )));
    }
}
