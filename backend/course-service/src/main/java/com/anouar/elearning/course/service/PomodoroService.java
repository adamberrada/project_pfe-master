package com.anouar.elearning.course.service;

import com.anouar.elearning.course.dto.PomodoroRequest;
import com.anouar.elearning.course.dto.PomodoroResponse;
import com.anouar.elearning.course.entity.PomodoroSession;
import com.anouar.elearning.course.repository.PomodoroSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PomodoroService {

    private final PomodoroSessionRepository repository;

    @Transactional
    public PomodoroResponse startSession(String learnerId, PomodoroRequest req) {
        PomodoroSession.SessionType type;
        try {
            type = PomodoroSession.SessionType.valueOf(req.getSessionType() != null ? req.getSessionType().toUpperCase() : "WORK");
        } catch (IllegalArgumentException e) {
            type = PomodoroSession.SessionType.WORK;
        }

        PomodoroSession session = PomodoroSession.builder()
                .learnerId(learnerId)
                .courseId(req.getCourseId())
                .sessionType(type)
                .cycleCount(1)
                .workDurationMinutes(req.getWorkDurationMinutes())
                .breakDurationMinutes(req.getBreakDurationMinutes())
                .startedAt(LocalDateTime.now())
                .completed(false)
                .build();

        session = repository.save(session);
        return toResponse(session);
    }

    @Transactional
    public PomodoroResponse completeSession(String sessionId, String learnerId) {
        PomodoroSession session = repository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));

        if (!session.getLearnerId().equals(learnerId)) {
            throw new RuntimeException("Unauthorized");
        }

        session.setCompleted(true);
        session.setEndedAt(LocalDateTime.now());
        session = repository.save(session);
        return toResponse(session);
    }

    public List<PomodoroResponse> getHistory(String learnerId) {
        return repository.findByLearnerIdOrderByStartedAtDesc(learnerId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<PomodoroResponse> getCourseSessions(String learnerId, String courseId) {
        return repository.findByLearnerIdAndCourseIdOrderByStartedAtDesc(learnerId, courseId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public long getCompletedCount(String learnerId) {
        return repository.countByLearnerIdAndCompletedTrue(learnerId);
    }

    public long getTodayMinutes(String learnerId) {
        LocalDateTime todayStart = LocalDateTime.now().withHour(0).withMinute(0).withSecond(0);
        List<PomodoroSession> todaySessions = repository
                .findByLearnerIdAndCompletedTrueAndStartedAtAfter(learnerId, todayStart);
        return todaySessions.stream()
                .mapToLong(s -> s.getSessionType() == PomodoroSession.SessionType.WORK
                        ? s.getWorkDurationMinutes() : 0)
                .sum();
    }

    private PomodoroResponse toResponse(PomodoroSession s) {
        return PomodoroResponse.builder()
                .id(s.getId())
                .learnerId(s.getLearnerId())
                .courseId(s.getCourseId())
                .sessionType(s.getSessionType().name())
                .cycleCount(s.getCycleCount())
                .workDurationMinutes(s.getWorkDurationMinutes())
                .breakDurationMinutes(s.getBreakDurationMinutes())
                .startedAt(s.getStartedAt())
                .endedAt(s.getEndedAt())
                .completed(s.isCompleted())
                .build();
    }
}
