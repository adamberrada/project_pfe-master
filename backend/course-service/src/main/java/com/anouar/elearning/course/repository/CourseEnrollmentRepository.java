package com.anouar.elearning.course.repository;

import com.anouar.elearning.course.entity.CourseEnrollment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface CourseEnrollmentRepository extends JpaRepository<CourseEnrollment, String> {
    Optional<CourseEnrollment> findByLearnerIdAndCourseId(String learnerId, String courseId);
    List<CourseEnrollment> findByLearnerIdAndActiveTrue(String learnerId);
    Page<CourseEnrollment> findByLearnerIdAndActiveTrue(String learnerId, Pageable pageable);

    @Query("SELECT FUNCTION('DATE', e.enrolledAt) as activityDate, COUNT(e) FROM CourseEnrollment e WHERE e.enrolledAt BETWEEN :start AND :end GROUP BY FUNCTION('DATE', e.enrolledAt)")
    List<Object[]> countByDateBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT FUNCTION('DATE', e.enrolledAt) as activityDate, COUNT(e) FROM CourseEnrollment e WHERE e.course.instructorId = :instructorId AND e.enrolledAt BETWEEN :start AND :end GROUP BY FUNCTION('DATE', e.enrolledAt)")
    List<Object[]> countByInstructorAndDateBetween(@Param("instructorId") String instructorId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT FUNCTION('DATE', e.enrolledAt) as activityDate, COUNT(e) FROM CourseEnrollment e WHERE e.learnerId = :learnerId AND e.enrolledAt BETWEEN :start AND :end GROUP BY FUNCTION('DATE', e.enrolledAt)")
    List<Object[]> countByLearnerAndDateBetween(@Param("learnerId") String learnerId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT COUNT(DISTINCT e.learnerId) FROM CourseEnrollment e WHERE e.active = true")
    long countDistinctActiveLearners();

    @Query("SELECT COUNT(DISTINCT e.learnerId) FROM CourseEnrollment e WHERE e.course.id = :courseId AND e.active = true")
    long countDistinctLearnersByCourseId(@Param("courseId") String courseId);
}
