package com.anouar.elearning.analytics.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.*;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class XpTransaction {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String learnerId;
    @Column(nullable = false) private int amount;
    @Column(nullable = false) private String reason;
    private String referenceId;
    @Column(nullable = false) private LocalDateTime createdAt;
}
