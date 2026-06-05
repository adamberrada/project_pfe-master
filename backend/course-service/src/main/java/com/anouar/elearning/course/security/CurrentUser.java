package com.anouar.elearning.course.security;

public record CurrentUser(String id, String role, String name) {

    public CurrentUser(String id, String role) {
        this(id, role, id);
    }
}
