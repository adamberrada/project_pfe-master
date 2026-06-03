package com.anouar.elearning.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AdminReplyDTO(
        @NotBlank(message = "Reply message is required")
        @Size(max = 5000, message = "Reply message must not exceed 5000 characters")
        String message
) {
}
