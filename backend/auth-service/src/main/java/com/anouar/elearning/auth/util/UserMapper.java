package com.anouar.elearning.auth.util;

import com.anouar.elearning.auth.dto.SocialLinksDto;
import com.anouar.elearning.auth.dto.UserResponse;
import com.anouar.elearning.auth.entity.SocialLinksEmbeddable;
import com.anouar.elearning.auth.entity.User;

public final class UserMapper {

    private UserMapper() {
    }

    public static UserResponse toResponse(User user) {
        return toResponse(user, null);
    }

    public static UserResponse toResponse(User user, String token) {
        SocialLinksEmbeddable socials = user.getSocials();
        SocialLinksDto socialsDto = null;
        if (socials != null && (socials.getWebsite() != null || socials.getLinkedin() != null
                || socials.getTwitter() != null || socials.getGithub() != null)) {
            socialsDto = SocialLinksDto.builder()
                    .website(socials.getWebsite())
                    .linkedin(socials.getLinkedin())
                    .twitter(socials.getTwitter())
                    .github(socials.getGithub())
                    .build();
        }

        return UserResponse.builder()
                .id(user.getId())
                .name(buildName(user))
                .email(user.getEmail())
                .role(RoleMapper.toFrontendRole(user.getRole()))
                .avatarUrl(user.getAvatarUrl())
                .bio(user.getBio())
                .phone(user.getPhone())
                .emailVerified(user.isEmailVerified())
                .phoneVerified(user.isPhoneVerified())
                .language(user.getLanguage())
                .socials(socialsDto)
                .status(user.getStatus() != null ? user.getStatus().name() : "ACTIVE")
                .createdAt(user.getCreatedAt() != null ? user.getCreatedAt().toLocalDate().toString() : null)
                .token(token)
                .build();
    }

    public static String buildName(User user) {
        return (user.getFirstname() + " " + user.getLastname()).trim();
    }

    public static void applyName(User user, String name) {
        if (name == null || name.isBlank()) {
            return;
        }
        String[] parts = name.trim().split("\\s+", 2);
        user.setFirstname(parts[0]);
        user.setLastname(parts.length > 1 ? parts[1] : "");
    }

    public static SocialLinksEmbeddable toEmbeddable(SocialLinksDto dto) {
        if (dto == null) {
            return new SocialLinksEmbeddable();
        }
        return SocialLinksEmbeddable.builder()
                .website(dto.getWebsite())
                .linkedin(dto.getLinkedin())
                .twitter(dto.getTwitter())
                .github(dto.getGithub())
                .build();
    }
}
