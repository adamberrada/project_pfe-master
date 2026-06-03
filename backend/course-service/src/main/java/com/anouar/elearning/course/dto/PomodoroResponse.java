package com.anouar.elearning.course.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PomodoroResponse {
    private String id;
    private String learnerId;
    private String courseId;
    private String sessionType;
    private int cycleCount;
    private int workDurationMinutes;
    private int breakDurationMinutes;
    private LocalDateTime startedAt;
    private LocalDateTime endedAt;
    private boolean completed;
}
