package com.anouar.elearning.auth.util;

import com.anouar.elearning.auth.entity.ERole;

public final class RoleMapper {

    private RoleMapper() {
    }

    public static String toFrontendRole(ERole role) {
        if (role == null) {
            return "LEARNER";
        }
        return switch (role) {
            case ROLE_ADMIN -> "ADMIN";
            case ROLE_INSTRUCTOR -> "TEACHER";
            default -> "LEARNER";
        };
    }

    public static ERole fromFrontendRole(String role) {
        if (role == null || role.isBlank()) {
            return ERole.ROLE_STUDENT;
        }
        return switch (role.trim().toUpperCase()) {
            case "ADMIN", "ROLE_ADMIN" -> ERole.ROLE_ADMIN;
            case "TEACHER", "INSTRUCTOR", "ROLE_INSTRUCTOR", "ROLE_TEACHER" -> ERole.ROLE_INSTRUCTOR;
            default -> ERole.ROLE_STUDENT;
        };
    }

    public static String toSpringAuthority(ERole role) {
        return switch (role) {
            case ROLE_ADMIN -> "ROLE_ADMIN";
            case ROLE_INSTRUCTOR -> "ROLE_TEACHER";
            default -> "ROLE_LEARNER";
        };
    }
}
