package com.anouar.elearning.analytics.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.*;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LearnerQuizAttempt {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String learnerId;
    @Column(nullable = false) private String quizId;
    @Column(nullable = false) private String quizTitle;
    @Column(nullable = false) private String courseId;
    @Column(nullable = false) private String courseTitle;
    @Column(nullable = false) private double scorePercent;
    private boolean passed;
    @Column(nullable = false) private LocalDateTime attemptedAt;
}
