package com.anouar.elearning.course.repository;

import com.anouar.elearning.course.entity.PomodoroSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PomodoroSessionRepository extends JpaRepository<PomodoroSession, String> {
    List<PomodoroSession> findByLearnerIdOrderByStartedAtDesc(String learnerId);
    List<PomodoroSession> findByLearnerIdAndCourseIdOrderByStartedAtDesc(String learnerId, String courseId);
    List<PomodoroSession> findByLearnerIdAndCompletedTrueAndStartedAtAfter(String learnerId, LocalDateTime after);
    long countByLearnerIdAndCompletedTrue(String learnerId);
}
