package com.anouar.elearning.auth.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class UserResponse {
    private String id;
    private String name;
    private String email;
    /** Frontend role: LEARNER | TEACHER | ADMIN */
    private String role;
    private String avatarUrl;
    private String bio;
    private String phone;
    private Boolean emailVerified;
    private Boolean phoneVerified;
    private String language;
    private SocialLinksDto socials;
    /** ACTIVE | PENDING | SUSPENDED */
    private String status;
    private String createdAt;
    /** Present only on login/register responses */
    private String token;
}
