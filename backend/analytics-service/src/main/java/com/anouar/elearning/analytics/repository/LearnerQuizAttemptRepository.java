package com.anouar.elearning.analytics.repository;

import com.anouar.elearning.analytics.entity.LearnerQuizAttempt;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LearnerQuizAttemptRepository extends JpaRepository<LearnerQuizAttempt, Long> {
    List<LearnerQuizAttempt> findByLearnerIdOrderByAttemptedAtDesc(String learnerId);
    List<LearnerQuizAttempt> findByLearnerIdAndAttemptedAtAfterOrderByAttemptedAtAsc(String learnerId, LocalDateTime after);
    List<LearnerQuizAttempt> findByLearnerIdAndCourseId(String learnerId, String courseId);
    long countByLearnerId(String learnerId);
}
