package com.anouar.elearning.course.repository;

import com.anouar.elearning.course.entity.Lesson;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LessonRepository extends JpaRepository<Lesson, String> {
    List<Lesson> findByChapterIdOrderByOrderIndexAsc(String chapterId);

    @Query("select count(l) from Lesson l where l.chapter.course.id = :courseId")
    int countByChapterCourseId(@Param("courseId") String courseId);
}
