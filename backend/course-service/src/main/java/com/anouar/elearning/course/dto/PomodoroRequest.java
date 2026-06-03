package com.anouar.elearning.course.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Data;

@Data
public class PomodoroRequest {
    private String courseId;
    private String sessionType;

    @Min(1) @Max(120)
    private int workDurationMinutes = 25;

    @Min(1) @Max(60)
    private int breakDurationMinutes = 5;
}
