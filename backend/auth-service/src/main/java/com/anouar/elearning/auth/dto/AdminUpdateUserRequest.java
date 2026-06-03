package com.anouar.elearning.auth.dto;

import com.anouar.elearning.auth.entity.AccountStatus;
import lombok.Data;

@Data
public class AdminUpdateUserRequest {
    private String name;
    private String email;
    private String role;
    private AccountStatus status;
}
