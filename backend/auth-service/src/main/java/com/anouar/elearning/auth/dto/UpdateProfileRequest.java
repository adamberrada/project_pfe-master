package com.anouar.elearning.auth.dto;

import lombok.Data;

@Data
public class UpdateProfileRequest {
    private String name;
    private String email;
    private String bio;
    private String avatarUrl;
    private String phone;
}
