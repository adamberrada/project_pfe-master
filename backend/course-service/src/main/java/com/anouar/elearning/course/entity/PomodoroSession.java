package com.anouar.elearning.course.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "pomodoro_sessions")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PomodoroSession {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "learner_id", nullable = false)
    private String learnerId;

    @Column(name = "course_id")
    private String courseId;

    @Enumerated(EnumType.STRING)
    @Column(name = "session_type", nullable = false)
    private SessionType sessionType;

    @Column(name = "cycle_count")
    private int cycleCount;

    @Column(name = "work_duration_minutes")
    private int workDurationMinutes;

    @Column(name = "break_duration_minutes")
    private int breakDurationMinutes;

    private LocalDateTime startedAt;
    private LocalDateTime endedAt;

    @Column(nullable = false)
    private boolean completed;

    public enum SessionType {
        WORK, SHORT_BREAK, LONG_BREAK
    }
}
