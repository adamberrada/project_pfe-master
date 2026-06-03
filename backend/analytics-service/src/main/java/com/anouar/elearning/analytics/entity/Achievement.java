package com.anouar.elearning.analytics.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.*;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Achievement {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String learnerId;
    @Column(nullable = false) private String code;
    @Column(nullable = false) private String label;
    @Column(nullable = false) private String description;
    private String iconUrl;
    @Column(nullable = false) private LocalDateTime earnedAt;
}
