package com.anouar.elearning.course.repository;

import com.anouar.elearning.course.entity.LessonProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface LessonProgressRepository extends JpaRepository<LessonProgress, String> {
    Optional<LessonProgress> findByLearnerIdAndLessonId(String learnerId, String lessonId);

    List<LessonProgress> findByLearnerId(String learnerId);

    List<LessonProgress> findByLearnerIdAndLessonChapterCourseId(String learnerId, String courseId);

    List<LessonProgress> findByLearnerIdAndCourseId(String learnerId, String courseId);

    int countByLearnerIdAndLessonChapterCourseIdAndCompletedTrue(String learnerId, String courseId);

    long countByLearnerIdAndCourseIdAndCompletedTrue(String learnerId, String courseId);

    long countByLearnerIdAndCourseId(String learnerId, String courseId);

    @Query("SELECT FUNCTION('DATE', lp.completedAt) as activityDate, COUNT(lp) FROM LessonProgress lp WHERE lp.learnerId = :learnerId AND lp.completed = true AND lp.completedAt BETWEEN :start AND :end GROUP BY FUNCTION('DATE', lp.completedAt)")
    List<Object[]> countCompletedByLearnerAndDateBetween(@Param("learnerId") String learnerId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT FUNCTION('DATE', lp.completedAt) as activityDate, COUNT(lp) FROM LessonProgress lp WHERE lp.completed = true AND lp.completedAt BETWEEN :start AND :end AND lp.lesson.chapter.course.instructorId = :instructorId GROUP BY FUNCTION('DATE', lp.completedAt)")
    List<Object[]> countCompletedByInstructorAndDateBetween(@Param("instructorId") String instructorId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT FUNCTION('DATE', lp.completedAt) as activityDate, COUNT(lp) FROM LessonProgress lp WHERE lp.completed = true AND lp.completedAt BETWEEN :start AND :end GROUP BY FUNCTION('DATE', lp.completedAt)")
    List<Object[]> countCompletedAllAndDateBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
