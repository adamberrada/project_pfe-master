package com.anouar.elearning.quiz.repository;

import com.anouar.elearning.quiz.entity.QuizSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface QuizSubmissionRepository extends JpaRepository<QuizSubmission, String> {
    List<QuizSubmission> findByQuizId(String quizId);

    List<QuizSubmission> findByLearnerIdAndQuizIdOrderBySubmittedAtDesc(String learnerId, String quizId);

    List<QuizSubmission> findByQuizCourseId(String courseId);

    List<QuizSubmission> findByLearnerIdOrderBySubmittedAtAsc(String learnerId);

    @Query("SELECT FUNCTION('DATE', qs.submittedAt) as activityDate, COUNT(qs) FROM QuizSubmission qs WHERE qs.learnerId = :learnerId AND qs.submittedAt BETWEEN :start AND :end GROUP BY FUNCTION('DATE', qs.submittedAt)")
    List<Object[]> countByLearnerAndDateBetween(@Param("learnerId") String learnerId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT FUNCTION('DATE', qs.submittedAt) as activityDate, COUNT(qs) FROM QuizSubmission qs WHERE qs.quiz.createdBy = :teacherId AND qs.submittedAt BETWEEN :start AND :end GROUP BY FUNCTION('DATE', qs.submittedAt)")
    List<Object[]> countByTeacherAndDateBetween(@Param("teacherId") String teacherId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT FUNCTION('DATE', qs.submittedAt) as activityDate, COUNT(qs) FROM QuizSubmission qs WHERE qs.submittedAt BETWEEN :start AND :end GROUP BY FUNCTION('DATE', qs.submittedAt)")
    List<Object[]> countAllByDateBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT COALESCE(SUM(qs.scoreObtained), 0) FROM QuizSubmission qs")
    long totalXpSum();
}
