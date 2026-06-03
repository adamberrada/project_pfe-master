package com.anouar.elearning.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SocialLinksDto {
    private String website;
    private String linkedin;
    private String twitter;
    private String github;
}
