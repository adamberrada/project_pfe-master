package com.anouar.elearning.quiz.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ScoreHistoryEntry {
    private String id;
    private String quizId;
    private String quizTitle;
    private String courseId;
    private Integer scoreObtained;
    private Integer maxScore;
    private Double percentage;
    private boolean passed;
    private LocalDateTime submittedAt;
}
