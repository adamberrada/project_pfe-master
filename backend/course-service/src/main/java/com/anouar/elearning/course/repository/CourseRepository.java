package com.anouar.elearning.course.repository;

import com.anouar.elearning.course.entity.Course;
import com.anouar.elearning.course.entity.CourseLevel;
import com.anouar.elearning.course.entity.CourseStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface CourseRepository extends JpaRepository<Course, String> {
    List<Course> findByInstructorId(String instructorId);

    Page<Course> findByInstructorId(String instructorId, Pageable pageable);

    List<Course> findByStatus(CourseStatus status);

    List<Course> findByCategoryIdAndStatus(String categoryId, CourseStatus status);

    Page<Course> findByCategoryIdAndStatus(String categoryId, CourseStatus status, Pageable pageable);

    List<Course> findBySubCategoryIdAndStatus(String subCategoryId, CourseStatus status);

    Page<Course> findBySubCategoryIdAndStatus(String subCategoryId, CourseStatus status, Pageable pageable);

    @Query("""
            select distinct c from Course c
            left join c.tags t
            where (:status is null or c.status = :status)
              and (:keyword is null or lower(c.title) like lower(concat('%', :keyword, '%'))
                   or lower(c.description) like lower(concat('%', :keyword, '%')))
              and (:tag is null or lower(t) = lower(:tag))
            """)
    List<Course> search(String keyword, String tag, CourseStatus status);

    @Query("""
            select distinct c from Course c
            left join c.tags t
            where (:status is null or c.status = :status)
              and (:keyword is null or lower(c.title) like lower(concat('%', :keyword, '%'))
                   or lower(c.description) like lower(concat('%', :keyword, '%')))
              and (:tag is null or lower(t) = lower(:tag))
            """)
    Page<Course> search(String keyword, String tag, CourseStatus status, Pageable pageable);

    @Query("""
            select distinct c from Course c
            left join c.tags t
            where c.status = 'PUBLISHED'
              and (:keyword is null or lower(c.title) like lower(concat('%', :keyword, '%'))
                   or lower(c.description) like lower(concat('%', :keyword, '%')))
              and (:tag is null or lower(t) = lower(:tag))
              and (:categoryId is null or c.category.id = :categoryId)
              and (:subCategoryId is null or c.subCategory.id = :subCategoryId)
              and (:level is null or c.level = :level)
              and (:minPrice is null or c.price >= :minPrice)
              and (:maxPrice is null or c.price <= :maxPrice)
            """)
    List<Course> searchPublished(
            @Param("keyword") String keyword, @Param("tag") String tag,
            @Param("categoryId") String categoryId, @Param("subCategoryId") String subCategoryId,
            @Param("level") CourseLevel level,
            @Param("minPrice") BigDecimal minPrice, @Param("maxPrice") BigDecimal maxPrice);

    @Query(value = """
            select distinct c from Course c
            left join c.tags t
            where c.status = 'PUBLISHED'
              and (:keyword is null or lower(c.title) like lower(concat('%', :keyword, '%'))
                   or lower(c.description) like lower(concat('%', :keyword, '%')))
              and (:tag is null or lower(t) = lower(:tag))
              and (:categoryId is null or c.category.id = :categoryId)
              and (:subCategoryId is null or c.subCategory.id = :subCategoryId)
              and (:level is null or c.level = :level)
              and (:minPrice is null or c.price >= :minPrice)
              and (:maxPrice is null or c.price <= :maxPrice)
            """,
            countQuery = """
            select count(distinct c) from Course c
            left join c.tags t
            where c.status = 'PUBLISHED'
              and (:keyword is null or lower(c.title) like lower(concat('%', :keyword, '%'))
                   or lower(c.description) like lower(concat('%', :keyword, '%')))
              and (:tag is null or lower(t) = lower(:tag))
              and (:categoryId is null or c.category.id = :categoryId)
              and (:subCategoryId is null or c.subCategory.id = :subCategoryId)
              and (:level is null or c.level = :level)
              and (:minPrice is null or c.price >= :minPrice)
              and (:maxPrice is null or c.price <= :maxPrice)
            """)
    Page<Course> searchPublished(
            @Param("keyword") String keyword, @Param("tag") String tag,
            @Param("categoryId") String categoryId, @Param("subCategoryId") String subCategoryId,
            @Param("level") CourseLevel level,
            @Param("minPrice") BigDecimal minPrice, @Param("maxPrice") BigDecimal maxPrice,
            Pageable pageable);

    @Query("""
            select distinct c.title from Course c
            where c.status = 'PUBLISHED'
              and lower(c.title) like lower(concat('%', :keyword, '%'))
            order by length(c.title) asc
            """)
    List<String> searchSuggestions(@Param("keyword") String keyword);

    @Query("select count(e) from CourseEnrollment e where e.course.id = :courseId and e.active = true")
    long countEnrollmentsByCourseId(@Param("courseId") String courseId);

    @Query("select count(f) from CourseFavorite f where f.course.id = :courseId")
    long countFavoritesByCourseId(@Param("courseId") String courseId);

    long countByStatus(CourseStatus status);

    List<Course> findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCase(String title, String description);
}
