package com.anouar.elearning.auth.entity;

import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Embeddable
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SocialLinksEmbeddable {
    private String website;
    private String linkedin;
    private String twitter;
    private String github;
}
