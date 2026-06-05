package com.anouar.elearning.course.service;

import com.anouar.elearning.course.dto.*;
import com.anouar.elearning.course.entity.*;
import com.anouar.elearning.course.exception.BusinessException;
import com.anouar.elearning.course.exception.ForbiddenException;
import com.anouar.elearning.course.exception.ResourceNotFoundException;
import com.anouar.elearning.course.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class CourseService {

    @Value("${elearning.analytics.url:http://localhost:8085}")
    private String analyticsServiceUrl;

    private RestTemplate restTemplate = new RestTemplate();

    private final CourseRepository courseRepository;
    private final CategoryRepository categoryRepository;
    private final SubCategoryRepository subCategoryRepository;
    private final ChapterRepository chapterRepository;
    private final LessonRepository lessonRepository;
    private final CourseFavoriteRepository favoriteRepository;
    private final CourseReviewRepository reviewRepository;
    private final NotificationService notificationService;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final LessonProgressRepository progressRepository;
    private final CourseMapper mapper;
    private final FileStorageService fileStorageService;

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public CourseResponse createCourse(String instructorId, CourseRequest request) {
        Category category = findCategory(request.getCategoryId());
        SubCategory subCategory = findSubCategoryOrNull(request.getSubCategoryId(), category.getId());

        Course course = Course.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .category(category)
                .subCategory(subCategory)
                .instructorId(instructorId)
                .thumbnailUrl(request.getThumbnailUrl())
                .level(request.getLevel())
                .status(CourseStatus.DRAFT)
                .price(request.getPrice())
                .durationInMinutes(request.getDurationInMinutes())
                .tags(request.getTags() == null ? new HashSet<>() : request.getTags())
                .build();

        return mapper.toCourseResponse(courseRepository.save(course));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public CourseResponse updateCourse(String instructorId, String courseId, CourseRequest request) {
        Course course = findOwnedCourse(instructorId, courseId);
        if (course.getStatus() == CourseStatus.PUBLISHED) {
            boolean isStructural = !course.getTitle().equals(request.getTitle())
                    || !course.getDescription().equals(request.getDescription());
            if (isStructural) {
                throw new BusinessException("A published course must be archived before structural modification");
            }
        }

        // Delete old thumbnail if a new one is provided
        String oldThumbnail = course.getThumbnailUrl();
        String newThumbnail = request.getThumbnailUrl();
        if (newThumbnail != null && !newThumbnail.equals(oldThumbnail) && oldThumbnail != null) {
            fileStorageService.deleteFile(oldThumbnail);
        }

        Category category = findCategory(request.getCategoryId());
        SubCategory subCategory = findSubCategoryOrNull(request.getSubCategoryId(), category.getId());
        course.setTitle(request.getTitle());
        course.setDescription(request.getDescription());
        course.setCategory(category);
        course.setSubCategory(subCategory);
        course.setLevel(request.getLevel());
        course.setPrice(request.getPrice());
        course.setDurationInMinutes(request.getDurationInMinutes());
        course.setTags(request.getTags() == null ? new HashSet<>() : request.getTags());
        course.setThumbnailUrl(newThumbnail);

        courseRepository.save(course);
        notificationService.notifyInstructorCourseUpdated(instructorId, course.getTitle());
        return mapper.toCourseResponse(course);
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public void deleteCourseByTeacher(String instructorId, String courseId) {
        Course course = findOwnedCourse(instructorId, courseId);
        courseRepository.delete(course);
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public void deleteCourseByAdmin(String courseId) {
        courseRepository.delete(findCourse(courseId));
    }

    // --- Admin chapter/lesson management (bypasses instructor ownership) ---

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public ChapterResponse createChapterByAdmin(String courseId, ChapterRequest request) {
        Course course = findCourse(courseId);
        Chapter chapter = Chapter.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .orderIndex(request.getOrderIndex())
                .course(course)
                .build();
        return mapper.toChapterResponse(chapterRepository.save(chapter));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public ChapterResponse updateChapterByAdmin(String courseId, String chapterId, ChapterRequest request) {
        Chapter chapter = findChapterInCourse(courseId, chapterId);
        chapter.setTitle(request.getTitle());
        chapter.setDescription(request.getDescription());
        chapter.setOrderIndex(request.getOrderIndex());
        return mapper.toChapterResponse(chapterRepository.save(chapter));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public void deleteChapterByAdmin(String courseId, String chapterId) {
        chapterRepository.delete(findChapterInCourse(courseId, chapterId));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public LessonResponse createLessonByAdmin(String courseId, String chapterId, LessonRequest request) {
        Chapter chapter = findChapterInCourse(courseId, chapterId);
        validateLessonPayload(request);
        Lesson lesson = Lesson.builder()
                .title(request.getTitle())
                .type(request.getType())
                .chapter(chapter)
                .build();
        if (request.getOrderIndex() != null) {
            lesson.setOrderIndex(request.getOrderIndex());
        } else {
            int maxOrder = lessonRepository.findByChapterIdOrderByOrderIndexAsc(chapterId)
                    .stream().mapToInt(Lesson::getOrderIndex).max().orElse(-1);
            lesson.setOrderIndex(maxOrder + 1);
        }
        applyLessonFields(lesson, request);
        return mapper.toLessonResponse(lessonRepository.save(lesson));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public LessonResponse updateLessonByAdmin(String courseId, String chapterId, String lessonId, LessonRequest request) {
        Lesson lesson = findLessonInChapter(courseId, chapterId, lessonId);
        validateLessonPayload(request);
        lesson.setTitle(request.getTitle());
        lesson.setType(request.getType());
        applyLessonFields(lesson, request);
        return mapper.toLessonResponse(lessonRepository.save(lesson));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public void deleteLessonByAdmin(String courseId, String chapterId, String lessonId) {
        lessonRepository.delete(findLessonInChapter(courseId, chapterId, lessonId));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public List<LessonResponse> reorderLessonsByAdmin(String courseId, String chapterId, LessonOrderRequest request) {
        findChapterInCourse(courseId, chapterId);
        List<Lesson> lessons = lessonRepository.findByChapterIdOrderByOrderIndexAsc(chapterId);
        request.getLessons().forEach(item -> {
            Lesson lesson = lessons.stream()
                    .filter(existing -> existing.getId().equals(item.getLessonId()))
                    .findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("Lesson not found in chapter: " + item.getLessonId()));
            lesson.setOrderIndex(item.getOrderIndex());
        });
        return mapper.toLessonResponses(lessonRepository.saveAll(lessons));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public CourseResponse submitCourse(String instructorId, String courseId) {
        Course course = findOwnedCourse(instructorId, courseId);
        if (course.getStatus() != CourseStatus.DRAFT && course.getStatus() != CourseStatus.REJECTED) {
            throw new BusinessException("Only draft or rejected courses can be submitted");
        }
        if (course.getChapters().isEmpty()) {
            throw new BusinessException("A course must contain at least one chapter before submission");
        }
        boolean hasLesson = course.getChapters().stream().anyMatch(chapter -> !chapter.getLessons().isEmpty());
        if (!hasLesson) {
            throw new BusinessException("A course must contain at least one lesson before submission");
        }
        course.setStatus(CourseStatus.SUBMITTED);
        CourseResponse response = mapper.toCourseResponse(courseRepository.save(course));
        try {
            notificationService.notifyAdminCourseSubmitted(course.getTitle(), course.getInstructorId());
        } catch (Exception ignored) {}
        return response;
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public CourseResponse archiveCourse(String instructorId, String courseId) {
        Course course = findOwnedCourse(instructorId, courseId);
        course.setStatus(CourseStatus.ARCHIVED);
        return mapper.toCourseResponse(courseRepository.save(course));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public CourseResponse approveCourse(String courseId) {
        Course course = findCourse(courseId);
        if (course.getStatus() != CourseStatus.SUBMITTED) {
            throw new BusinessException("Only submitted courses can be approved");
        }
        course.setStatus(CourseStatus.PUBLISHED);
        return mapper.toCourseResponse(courseRepository.save(course));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public CourseResponse rejectCourse(String courseId, String reason) {
        Course course = findCourse(courseId);
        if (course.getStatus() != CourseStatus.SUBMITTED) {
            throw new BusinessException("Only submitted courses can be rejected");
        }
        course.setStatus(CourseStatus.REJECTED);
        return mapper.toCourseResponse(courseRepository.save(course));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public CourseResponse createCourseByAdmin(CourseRequest request) {
        Category category = findCategory(request.getCategoryId());
        SubCategory subCategory = findSubCategoryOrNull(request.getSubCategoryId(), category.getId());

        Course course = Course.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .category(category)
                .subCategory(subCategory)
                .instructorId(request.getInstructorId() != null ? request.getInstructorId() : "admin")
                .thumbnailUrl(request.getThumbnailUrl())
                .level(request.getLevel())
                .status(CourseStatus.DRAFT)
                .price(request.getPrice())
                .durationInMinutes(request.getDurationInMinutes())
                .tags(request.getTags() == null ? new HashSet<>() : request.getTags())
                .build();

        return mapper.toCourseResponse(courseRepository.save(course));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public CourseResponse updateCourseByAdmin(String courseId, CourseRequest request) {
        Course course = findCourse(courseId);
        Category category = findCategory(request.getCategoryId());
        SubCategory subCategory = findSubCategoryOrNull(request.getSubCategoryId(), category.getId());
        course.setTitle(request.getTitle());
        course.setDescription(request.getDescription());
        course.setCategory(category);
        course.setSubCategory(subCategory);
        course.setThumbnailUrl(request.getThumbnailUrl());
        course.setLevel(request.getLevel());
        course.setPrice(request.getPrice());
        course.setDurationInMinutes(request.getDurationInMinutes());
        course.setTags(request.getTags() == null ? new HashSet<>() : request.getTags());
        if (request.getInstructorId() != null) {
            course.setInstructorId(request.getInstructorId());
        }
        return mapper.toCourseResponse(courseRepository.save(course));
    }

    public List<CourseResponse> getTeacherCourses(String instructorId) {
        return enrichWithRatings(mapper.toCourseResponses(courseRepository.findByInstructorId(instructorId)));
    }

    public Page<CourseResponse> getTeacherCourses(String instructorId, Pageable pageable) {
        return enrichWithRatingsPage(mapper.toCourseResponsePage(courseRepository.findByInstructorId(instructorId, pageable)));
    }

    public CourseResponse getTeacherCourse(String instructorId, String courseId) {
        return enrichWithReviews(enrichWithRating(mapper.toCourseResponse(findOwnedCourse(instructorId, courseId))));
    }

    public List<CourseResponse> getAllCoursesForAdmin(String keyword, String tag) {
        return enrichWithRatings(mapper.toCourseResponses(courseRepository.search(blankToNull(keyword), blankToNull(tag), null)));
    }

    public Page<CourseResponse> getAllCoursesForAdmin(String keyword, String tag, Pageable pageable) {
        return enrichWithRatingsPage(mapper.toCourseResponsePage(
                courseRepository.search(blankToNull(keyword), blankToNull(tag), null, pageable)));
    }

    public List<CourseResponse> browsePublishedCourses(String categoryId, String subCategoryId, String keyword, String tag, String learnerId) {
        List<CourseResponse> responses;
        if (subCategoryId != null && !subCategoryId.isBlank()) {
            responses = mapper.toCourseResponses(courseRepository.findBySubCategoryIdAndStatus(subCategoryId, CourseStatus.PUBLISHED));
        } else if (categoryId != null && !categoryId.isBlank()) {
            responses = mapper.toCourseResponses(courseRepository.findByCategoryIdAndStatus(categoryId, CourseStatus.PUBLISHED));
        } else {
            responses = mapper.toCourseResponses(courseRepository.search(blankToNull(keyword), blankToNull(tag), CourseStatus.PUBLISHED));
        }
        return enrichWithFavorites(enrichWithRatings(responses), learnerId);
    }

    @Cacheable(value = "courses", key = "'browse_'+#pageable.pageNumber+'_'+#pageable.pageSize")
    public Page<CourseResponse> browsePublishedCourses(String categoryId, String subCategoryId, String keyword, String tag, String learnerId, Pageable pageable) {
        Page<Course> coursePage;
        if (subCategoryId != null && !subCategoryId.isBlank()) {
            coursePage = courseRepository.findBySubCategoryIdAndStatus(subCategoryId, CourseStatus.PUBLISHED, pageable);
        } else if (categoryId != null && !categoryId.isBlank()) {
            coursePage = courseRepository.findByCategoryIdAndStatus(categoryId, CourseStatus.PUBLISHED, pageable);
        } else {
            coursePage = courseRepository.search(blankToNull(keyword), blankToNull(tag), CourseStatus.PUBLISHED, pageable);
        }
        return enrichWithEnrolledPage(enrichWithFavoritesPage(enrichWithRatingsPage(mapper.toCourseResponsePage(coursePage)), learnerId), learnerId);
    }

    public Page<CourseResponse> getPublicCoursesByCategory(String categoryId, String sortBy, String learnerId, Pageable pageable) {
        Page<Course> coursePage = courseRepository.findByCategoryIdAndStatus(categoryId, CourseStatus.PUBLISHED, pageable);
        return enrichWithEnrolledPage(enrichWithFavoritesPage(enrichWithRatingsPage(mapper.toCourseResponsePage(coursePage)), learnerId), learnerId);
    }

    public Page<CourseResponse> getPublicCoursesBySubCategory(String subCategoryId, String sortBy, String learnerId, Pageable pageable) {
        Page<Course> coursePage = courseRepository.findBySubCategoryIdAndStatus(subCategoryId, CourseStatus.PUBLISHED, pageable);
        return enrichWithEnrolledPage(enrichWithFavoritesPage(enrichWithRatingsPage(mapper.toCourseResponsePage(coursePage)), learnerId), learnerId);
    }

    public Page<CourseResponse> getLearnerCourses(String learnerId, Pageable pageable) {
        Page<CourseEnrollment> enrollmentPage = enrollmentRepository.findByLearnerIdAndActiveTrue(learnerId, pageable);
        List<Course> courses = enrollmentPage.getContent().stream()
                .map(CourseEnrollment::getCourse)
                .toList();
        Page<CourseResponse> responsePage = new PageImpl<>(
                mapper.toCourseResponses(courses),
                pageable,
                enrollmentPage.getTotalElements()
        );
        return enrichWithFavoritesPage(enrichWithRatingsPage(enrichWithReviewsPage(responsePage)), learnerId);
    }

    public CourseResponse getLearnerCourse(String learnerId, String courseId) {
        Course course = findPublishedCourse(courseId);
        return enrichWithProgress(
            enrichWithReviews(enrichWithRating(enrichWithFavorite(mapper.toCourseResponse(course), learnerId))),
            learnerId);
    }

    @Cacheable(value = "courses", key = "#courseId + ':' + (#learnerId != null ? #learnerId : 'anonymous')")
    public CourseResponse getPublishedCourse(String courseId, String learnerId) {
        Course course = findCourse(courseId);
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new ResourceNotFoundException("Published course not found with id: " + courseId);
        }
        return enrichWithProgress(
            enrichWithEnrolled(
            enrichWithReviews(enrichWithRating(enrichWithFavorite(mapper.toCourseResponse(course), learnerId))),
            learnerId),
            learnerId);
    }

    @Cacheable(value = "courses", key = "#courseId + ':' + (#learnerId != null ? #learnerId : 'anonymous')")
    public CourseResponse getAnyCourse(String courseId, String learnerId) {
        return enrichWithProgress(
            enrichWithEnrolled(
            enrichWithReviews(enrichWithRating(enrichWithFavorite(mapper.toCourseResponse(findCourse(courseId)), learnerId))),
            learnerId),
            learnerId);
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public ChapterResponse createChapter(String instructorId, String courseId, ChapterRequest request) {
        Course course = findOwnedCourse(instructorId, courseId);
        Chapter chapter = Chapter.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .orderIndex(request.getOrderIndex())
                .course(course)
                .build();
        return mapper.toChapterResponse(chapterRepository.save(chapter));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public ChapterResponse updateChapter(String instructorId, String courseId, String chapterId, ChapterRequest request) {
        Chapter chapter = findOwnedChapter(instructorId, courseId, chapterId);
        chapter.setTitle(request.getTitle());
        chapter.setDescription(request.getDescription());
        chapter.setOrderIndex(request.getOrderIndex());
        return mapper.toChapterResponse(chapterRepository.save(chapter));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public void deleteChapter(String instructorId, String courseId, String chapterId) {
        chapterRepository.delete(findOwnedChapter(instructorId, courseId, chapterId));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public LessonResponse createLesson(String instructorId, String courseId, String chapterId, LessonRequest request) {
        Chapter chapter = findOwnedChapter(instructorId, courseId, chapterId);
        validateLessonPayload(request);
        Lesson lesson = Lesson.builder()
                .title(request.getTitle())
                .type(request.getType())
                .chapter(chapter)
                .build();
        if (request.getOrderIndex() != null) {
            lesson.setOrderIndex(request.getOrderIndex());
        } else {
            int maxOrder = lessonRepository.findByChapterIdOrderByOrderIndexAsc(chapterId)
                    .stream().mapToInt(Lesson::getOrderIndex).max().orElse(-1);
            lesson.setOrderIndex(maxOrder + 1);
        }
        applyLessonFields(lesson, request);
        return mapper.toLessonResponse(lessonRepository.save(lesson));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public LessonResponse updateLesson(String instructorId, String courseId, String chapterId, String lessonId, LessonRequest request) {
        Lesson lesson = findOwnedLesson(instructorId, courseId, chapterId, lessonId);
        validateLessonPayload(request);
        lesson.setTitle(request.getTitle());
        lesson.setType(request.getType());
        applyLessonFields(lesson, request);
        return mapper.toLessonResponse(lessonRepository.save(lesson));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public void deleteLesson(String instructorId, String courseId, String chapterId, String lessonId) {
        lessonRepository.delete(findOwnedLesson(instructorId, courseId, chapterId, lessonId));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public List<LessonResponse> reorderLessons(String instructorId, String courseId, String chapterId, LessonOrderRequest request) {
        findOwnedChapter(instructorId, courseId, chapterId);
        List<Lesson> lessons = lessonRepository.findByChapterIdOrderByOrderIndexAsc(chapterId);
        request.getLessons().forEach(item -> {
            Lesson lesson = lessons.stream()
                    .filter(existing -> existing.getId().equals(item.getLessonId()))
                    .findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("Lesson not found in chapter: " + item.getLessonId()));
            lesson.setOrderIndex(item.getOrderIndex());
        });
        return mapper.toLessonResponses(lessonRepository.saveAll(lessons));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public ProgressResponse completeLesson(String learnerId, String lessonId) {
        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found with id: " + lessonId));
        Course course = lesson.getChapter().getCourse();
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new BusinessException("Only published courses can be followed");
        }
        checkEnrolled(learnerId, course);

        LessonProgress progress = progressRepository.findByLearnerIdAndLessonId(learnerId, lessonId)
                .orElse(LessonProgress.builder()
                        .learnerId(learnerId)
                        .lesson(lesson)
                        .courseId(course.getId())
                        .build());
        progress.setCompleted(true);
        progress.setCompletedAt(LocalDateTime.now());
        progressRepository.save(progress);

        fireLessonCompleteEvent(learnerId, course.getId());

        return buildProgressResponse(learnerId, lesson, progress);
    }

    private void fireLessonCompleteEvent(String learnerId, String courseId) {
        try {
            int completed = progressRepository.countByLearnerIdAndLessonChapterCourseIdAndCompletedTrue(learnerId, courseId);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            Map<String, Object> body = Map.of(
                    "learnerId", learnerId,
                    "minutesSpent", 10,
                    "lessonsCompleted", completed,
                    "activityDate", LocalDate.now().toString()
            );
            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            restTemplate.postForEntity(
                    analyticsServiceUrl + "/api/internal/analytics/events/lesson-complete",
                    request,
                    String.class
            );
        } catch (Exception e) {
            log.warn("Failed to fire lesson complete event to analytics: {}", e.getMessage());
        }
    }

    private void fireEnrollmentEvent(String learnerId, String courseId, String instructorId, BigDecimal price) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            Map<String, Object> body = Map.of(
                    "learnerId", learnerId,
                    "courseId", courseId,
                    "teacherId", instructorId,
                    "courseTitle", "",
                    "amount", price != null ? price.doubleValue() : 0.0
            );
            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            restTemplate.postForEntity(
                    analyticsServiceUrl + "/api/internal/analytics/events/enrollment",
                    request,
                    String.class
            );
        } catch (Exception e) {
            log.warn("Failed to fire enrollment event to analytics: {}", e.getMessage());
        }
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public CourseResponse addFavorite(String learnerId, String courseId) {
        Course course = findPublishedCourse(courseId);
        favoriteRepository.findByLearnerIdAndCourseId(learnerId, courseId)
                .ifPresentOrElse(
                        favoriteRepository::delete,
                        () -> favoriteRepository.save(CourseFavorite.builder()
                                .learnerId(learnerId)
                                .course(course)
                                .build()));
        return enrichWithReviews(enrichWithRating(enrichWithFavorite(mapper.toCourseResponse(course), learnerId)));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public CourseResponse enrollCourse(String learnerId, String courseId) {
        Course course = findPublishedCourse(courseId);
        ensureActiveEnrollment(learnerId, course);
        fireEnrollmentEvent(learnerId, courseId, course.getInstructorId(), course.getPrice());
        return enrichWithReviews(enrichWithRating(mapper.toCourseResponse(course)));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public ReviewResponse reviewCourse(String learnerId, String courseId, ReviewRequest request) {
        Course course = findPublishedCourse(courseId);
        checkEnrolled(learnerId, course);
        double progress = getLearnerCourseProgress(learnerId, courseId);
        if (progress < 80.0) {
            throw new BusinessException("Vous devez avoir terminé au moins 80% du cours avant de laisser un avis");
        }
        CourseReview review = reviewRepository.findByLearnerIdAndCourseId(learnerId, courseId)
                .orElse(CourseReview.builder().learnerId(learnerId).course(course).build());
        review.setRating(request.getRating());
        review.setComment(request.getComment());
        return mapper.toReviewResponse(reviewRepository.save(review));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public void unenroll(String learnerId, String courseId) {
        CourseEnrollment enrollment = enrollmentRepository.findByLearnerIdAndCourseId(learnerId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found for course: " + courseId));
        enrollment.setActive(false);
        enrollment.setUnenrolledAt(LocalDateTime.now());
        enrollmentRepository.save(enrollment);
    }

    // ======================== RECOMMENDATIONS ========================

    public List<CourseResponse> getRecommendedCourses(String learnerId) {
        List<Course> published = courseRepository.findByStatus(CourseStatus.PUBLISHED);
        List<Course> scored = published.stream()
                .map(c -> {
                    long enrollmentCount = courseRepository.countEnrollmentsByCourseId(c.getId());
                    long favoriteCount = courseRepository.countFavoritesByCourseId(c.getId());
                    List<CourseReview> reviews = reviewRepository.findByCourseId(c.getId());
                    double avgRating = reviews.stream().mapToInt(CourseReview::getRating).average().orElse(0.0);
                    int reviewCount = reviews.size();
                    double score = enrollmentCount * 3 + favoriteCount * 2 + avgRating * (reviewCount > 0 ? 1 : 0) + reviewCount * 0.5;
                    return Map.entry(c, score);
                })
                .sorted((a, b) -> Double.compare(b.getValue(), a.getValue()))
                .limit(12)
                .map(Map.Entry::getKey)
                .toList();
        return enrichWithFavorites(enrichWithRatings(mapper.toCourseResponses(scored)), learnerId);
    }

    // ======================== ENHANCED SEARCH ========================

    public List<CourseResponse> searchPublishedCourses(
            String keyword, String tag, String categoryId, String subCategoryId,
            CourseLevel level, BigDecimal minPrice, BigDecimal maxPrice,
            String sortBy, String learnerId
    ) {
        List<Course> results = courseRepository.searchPublished(
                blankToNull(keyword), blankToNull(tag),
                blankToNull(categoryId), blankToNull(subCategoryId),
                level, minPrice, maxPrice);
        List<CourseResponse> responses = enrichWithFavorites(enrichWithRatings(mapper.toCourseResponses(results)), learnerId);

        Comparator<CourseResponse> comparator = switch (blankToNull(sortBy) != null ? sortBy : "popularity") {
            case "rating" -> Comparator.comparingDouble(CourseResponse::getAverageRating).reversed();
            case "price-asc" -> Comparator.comparingDouble((CourseResponse r) -> r.getPrice().doubleValue());
            case "price-desc" -> Comparator.comparingDouble((CourseResponse r) -> r.getPrice().doubleValue()).reversed();
            case "newest" -> Comparator.comparing(CourseResponse::getCreatedAt).reversed();
            case "popularity" ->
                    Comparator.<CourseResponse>comparingInt(r -> r.getRatingCount() != null ? r.getRatingCount() : 0).reversed()
                            .thenComparingDouble(r -> r.getAverageRating() != null ? r.getAverageRating() : 0.0);
            default -> Comparator.comparing(CourseResponse::getTitle);
        };
        responses.sort(comparator);
        return responses;
    }

    public Page<CourseResponse> searchPublishedCourses(
            String keyword, String tag, String categoryId, String subCategoryId,
            CourseLevel level, BigDecimal minPrice, BigDecimal maxPrice,
            String sortBy, String learnerId, Pageable pageable
    ) {
        Page<Course> results = courseRepository.searchPublished(
                blankToNull(keyword), blankToNull(tag),
                blankToNull(categoryId), blankToNull(subCategoryId),
                level, minPrice, maxPrice, pageable);
        Page<CourseResponse> responses = enrichWithEnrolledPage(enrichWithFavoritesPage(enrichWithRatingsPage(mapper.toCourseResponsePage(results)), learnerId), learnerId);

        if (responses.hasContent() && sortBy != null && !sortBy.equals("popularity")) {
            Comparator<CourseResponse> comparator = switch (sortBy) {
                case "rating" -> Comparator.comparingDouble(CourseResponse::getAverageRating).reversed();
                case "price-asc" -> Comparator.comparingDouble((CourseResponse r) -> r.getPrice().doubleValue());
                case "price-desc" -> Comparator.comparingDouble((CourseResponse r) -> r.getPrice().doubleValue()).reversed();
                case "newest" -> Comparator.comparing(CourseResponse::getCreatedAt).reversed();
                default -> null;
            };
            if (comparator != null) {
                List<CourseResponse> sorted = new ArrayList<>(responses.getContent());
                sorted.sort(comparator);
                return new PageImpl<>(sorted, pageable, responses.getTotalElements());
            }
        }
        return responses;
    }

    public List<String> searchSuggestions(String keyword) {
        if (keyword == null || keyword.isBlank()) return List.of();
        return courseRepository.searchSuggestions(keyword).stream().limit(5).toList();
    }

    public List<CourseResponse> searchCourses(String query) {
        return courseRepository.findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCase(query, query)
            .stream()
            .map(mapper::toCourseResponse)
            .toList();
    }

    // ======================== REVIEWS ========================

    public List<ReviewResponse> getCourseReviews(String courseId) {
        Course course = findCourse(courseId);
        return reviewRepository.findByCourseIdOrderByCreatedAtDesc(course.getId())
                .stream().map(mapper::toReviewResponse).toList();
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public ReviewResponse updateReview(String learnerId, String reviewId, ReviewRequest request) {
        CourseReview review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found with id: " + reviewId));
        if (!review.getLearnerId().equals(learnerId)) {
            throw new ForbiddenException("You can only update your own reviews");
        }
        review.setRating(request.getRating());
        review.setComment(request.getComment());
        return mapper.toReviewResponse(reviewRepository.save(review));
    }

    @CacheEvict(value = "courses", allEntries = true)
    @Transactional
    public void deleteReview(String learnerId, String reviewId) {
        CourseReview review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found with id: " + reviewId));
        if (!review.getLearnerId().equals(learnerId)) {
            throw new ForbiddenException("You can only delete your own reviews");
        }
        reviewRepository.delete(review);
    }

    public List<LessonProgress> getLessonProgress(String learnerId, String courseId) {
        return progressRepository.findByLearnerIdAndCourseId(learnerId, courseId);
    }

    public double getLearnerCourseProgress(String learnerId, String courseId) {
        int totalLessons = lessonRepository.countByChapterCourseId(courseId);
        if (totalLessons == 0) return 0;
        int completed = progressRepository.countByLearnerIdAndLessonChapterCourseIdAndCompletedTrue(learnerId, courseId);
        return (completed * 100.0) / totalLessons;
    }

    public double getAverageRating(String courseId) {
        Course course = findCourse(courseId);
        List<CourseReview> reviews = reviewRepository.findByCourseId(course.getId());
        if (reviews.isEmpty()) return 0.0;
        return Math.round(reviews.stream().mapToInt(CourseReview::getRating).average().orElse(0.0) * 10.0) / 10.0;
    }

    public boolean canReviewCourse(String learnerId, String courseId) {
        double progress = getLearnerCourseProgress(learnerId, courseId);
        return progress >= 80.0;
    }

    public boolean isCourseCompleted(String learnerId, String courseId) {
        checkEnrolled(learnerId, findCourse(courseId));
        int totalLessons = lessonRepository.countByChapterCourseId(courseId);
        if (totalLessons == 0) return false;
        int completed = progressRepository.countByLearnerIdAndLessonChapterCourseIdAndCompletedTrue(learnerId, courseId);
        return completed == totalLessons;
    }

    // ======================== HELPERS ========================

    private CourseResponse enrichWithProgress(CourseResponse response, String learnerId) {
        if (learnerId == null) return response;
        List<LessonProgress> progressList = progressRepository.findByLearnerId(learnerId);
        Set<String> completedLessonIds = progressList.stream()
            .filter(LessonProgress::isCompleted)
            .map(p -> p.getLesson().getId())
            .collect(Collectors.toSet());
        if (response.getChapters() != null) {
            for (ChapterResponse chapter : response.getChapters()) {
                if (chapter.getLessons() != null) {
                    for (LessonResponse lesson : chapter.getLessons()) {
                        if (completedLessonIds.contains(lesson.getId())) {
                            lesson.setCompleted(true);
                        }
                    }
                }
            }
        }
        return response;
    }

    private CourseResponse enrichWithFavorite(CourseResponse response, String learnerId) {
        if (learnerId == null) return response;
        boolean isFav = favoriteRepository.findByLearnerIdAndCourseId(learnerId, response.getId()).isPresent();
        response.setFavorite(isFav);
        return response;
    }

    private Page<CourseResponse> enrichWithFavoritesPage(Page<CourseResponse> responses, String learnerId) {
        if (learnerId == null) return responses;
        Set<String> favoritedIds = favoriteRepository.findByLearnerId(learnerId)
                .stream().map(f -> f.getCourse().getId()).collect(Collectors.toSet());
        responses.forEach(r -> r.setFavorite(favoritedIds.contains(r.getId())));
        return responses;
    }

    private CourseResponse enrichWithEnrolled(CourseResponse response, String learnerId) {
        if (learnerId == null) return response;
        boolean enrolled = enrollmentRepository.findByLearnerIdAndCourseId(learnerId, response.getId())
                .map(CourseEnrollment::isActive)
                .orElse(false);
        response.setEnrolled(enrolled);
        return response;
    }

    private Page<CourseResponse> enrichWithEnrolledPage(Page<CourseResponse> responses, String learnerId) {
        if (learnerId == null) return responses;
        List<CourseEnrollment> enrollments = enrollmentRepository.findByLearnerIdAndActiveTrue(learnerId);
        Set<String> enrolledIds = enrollments.stream().map(e -> e.getCourse().getId()).collect(Collectors.toSet());
        responses.forEach(r -> r.setEnrolled(enrolledIds.contains(r.getId())));
        return responses;
    }

    private Page<CourseResponse> enrichWithRatingsPage(Page<CourseResponse> responses) {
        responses.forEach(this::enrichWithRating);
        return responses;
    }

    private Page<CourseResponse> enrichWithReviewsPage(Page<CourseResponse> responses) {
        responses.forEach(this::enrichWithReviews);
        return responses;
    }

    private List<CourseResponse> enrichWithFavorites(List<CourseResponse> responses, String learnerId) {
        if (learnerId == null) return responses;
        Set<String> favoritedIds = favoriteRepository.findByLearnerId(learnerId)
                .stream().map(f -> f.getCourse().getId()).collect(Collectors.toSet());
        responses.forEach(r -> r.setFavorite(favoritedIds.contains(r.getId())));
        return responses;
    }

    private CourseResponse enrichWithRating(CourseResponse response) {
        List<CourseReview> reviews = reviewRepository.findByCourseId(response.getId());
        if (reviews.isEmpty()) {
            response.setAverageRating(0.0);
            response.setRatingCount(0);
        } else {
            double avg = reviews.stream().mapToInt(CourseReview::getRating).average().orElse(0.0);
            response.setAverageRating(Math.round(avg * 10.0) / 10.0);
            response.setRatingCount(reviews.size());
        }
        response.setStudentsCount((int) enrollmentRepository.countDistinctLearnersByCourseId(response.getId()));
        return response;
    }

    private CourseResponse enrichWithReviews(CourseResponse response) {
        List<CourseReview> reviews = reviewRepository.findByCourseId(response.getId());
        response.setReviews(reviews.stream().map(mapper::toReviewResponse).toList());
        return response;
    }

    private CourseResponse enrichWithStudentsCount(CourseResponse response) {
        if (response != null) {
            response.setStudentsCount((int) enrollmentRepository.countDistinctLearnersByCourseId(response.getId()));
        }
        return response;
    }

    private List<CourseResponse> enrichWithRatings(List<CourseResponse> responses) {
        responses.forEach(this::enrichWithRating);
        responses.forEach(this::enrichWithStudentsCount);
        return responses;
    }

    private List<CourseResponse> enrichWithReviews(List<CourseResponse> responses) {
        responses.forEach(this::enrichWithReviews);
        responses.forEach(this::enrichWithStudentsCount);
        return responses;
    }

    private List<CourseResponse> enrichWithStudentsCount(List<CourseResponse> responses) {
        responses.forEach(this::enrichWithStudentsCount);
        return responses;
    }

    private void ensureActiveEnrollment(String learnerId, Course course) {
        CourseEnrollment enrollment = enrollmentRepository.findByLearnerIdAndCourseId(learnerId, course.getId())
                .orElseGet(() -> enrollmentRepository.save(CourseEnrollment.builder()
                        .learnerId(learnerId)
                        .course(course)
                        .active(true)
                        .build()));
        if (!enrollment.isActive()) {
            enrollment.setActive(true);
            enrollment.setUnenrolledAt(null);
            enrollmentRepository.save(enrollment);
        }
    }

    private void checkEnrolled(String learnerId, Course course) {
        CourseEnrollment enrollment = enrollmentRepository.findByLearnerIdAndCourseId(learnerId, course.getId())
                .orElseThrow(() -> new BusinessException("Learner is not enrolled in this course"));
        if (!enrollment.isActive()) {
            throw new BusinessException("Learner is not enrolled in this course");
        }
    }

    private ProgressResponse buildProgressResponse(String learnerId, Lesson lesson, LessonProgress progress) {
        Course course = lesson.getChapter().getCourse();
        int totalLessons = course.getChapters().stream().mapToInt(chapter -> chapter.getLessons().size()).sum();
        int completedLessons = progressRepository.countByLearnerIdAndLessonChapterCourseIdAndCompletedTrue(learnerId, course.getId());
        double percentage = totalLessons == 0 ? 0 : (completedLessons * 100.0) / totalLessons;
        return ProgressResponse.builder()
                .learnerId(learnerId)
                .lessonId(lesson.getId())
                .courseId(course.getId())
                .completed(progress.isCompleted())
                .completedLessons(completedLessons)
                .totalLessons(totalLessons)
                .percentage(percentage)
                .completedAt(progress.getCompletedAt())
                .build();
    }

    private void validateLessonPayload(LessonRequest request) {
        String url = resolveUrl(request);
        String content = resolveContent(request);
        switch (request.getType()) {
            case VIDEO -> {
                if (url == null || url.isBlank()) {
                    throw new BusinessException("A VIDEO lesson requires videoUrl or url");
                }
            }
            case EXTERNAL_LINK -> {
                if (url == null || url.isBlank()) {
                    throw new BusinessException("An EXTERNAL_LINK lesson requires externalUrl or url");
                }
            }
            case TEXT -> {
                if (content == null || content.isBlank()) {
                    throw new BusinessException("A TEXT lesson requires textContent or content");
                }
            }
        }
    }

    private String resolveUrl(LessonRequest request) {
        return firstNonBlank(request.getUrl(), request.getVideoUrl(), request.getExternalUrl());
    }

    private String resolveContent(LessonRequest request) {
        return firstNonBlank(request.getContent(), request.getTextContent());
    }

    private String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) return v;
        }
        return null;
    }

    private void applyLessonFields(Lesson lesson, LessonRequest request) {
        lesson.setTitle(request.getTitle());
        lesson.setType(request.getType());
        String url = resolveUrl(request);
        if (request.getType() == LessonType.VIDEO) {
            lesson.setVideoUrl(url);
        } else if (request.getType() == LessonType.EXTERNAL_LINK) {
            lesson.setExternalUrl(url);
        }
        lesson.setTextContent(resolveContent(request));
        if (request.getOrderIndex() != null) {
            lesson.setOrderIndex(request.getOrderIndex());
        }
    }

    public CourseStatsResponse getCourseStats() {
        long totalCourses = courseRepository.count();
        long pendingApprovals = courseRepository.countByStatus(CourseStatus.SUBMITTED);

        List<Category> categories = categoryRepository.findAll();
        List<Course> allCourses = courseRepository.findAll();
        Map<String, Long> categoryCount = new HashMap<>();
        for (Course c : allCourses) {
            if (c.getCategory() != null) {
                String name = c.getCategory().getName();
                categoryCount.merge(name, 1L, Long::sum);
            }
        }
        List<CourseStatsResponse.CategoryCount> coursesByCategory = categories.stream()
                .map(cat -> new CourseStatsResponse.CategoryCount(cat.getName(),
                        categoryCount.getOrDefault(cat.getName(), 0L)))
                .toList();

        return new CourseStatsResponse(totalCourses, pendingApprovals, coursesByCategory);
    }

    private Course findOwnedCourse(String instructorId, String courseId) {
        Course course = findCourse(courseId);
        if (!course.getInstructorId().equals(instructorId)) {
            throw new ForbiddenException("You can only manage your own courses");
        }
        return course;
    }

    private Chapter findOwnedChapter(String instructorId, String courseId, String chapterId) {
        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new ResourceNotFoundException("Chapter not found with id: " + chapterId));
        if (!chapter.getCourse().getId().equals(courseId)) {
            throw new ResourceNotFoundException("Chapter not found in course: " + courseId);
        }
        if (!chapter.getCourse().getInstructorId().equals(instructorId)) {
            throw new ForbiddenException("You can only manage chapters of your own courses");
        }
        return chapter;
    }

    private Lesson findOwnedLesson(String instructorId, String courseId, String chapterId, String lessonId) {
        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found with id: " + lessonId));
        Chapter chapter = lesson.getChapter();
        if (!chapter.getId().equals(chapterId) || !chapter.getCourse().getId().equals(courseId)) {
            throw new ResourceNotFoundException("Lesson not found in chapter: " + chapterId);
        }
        if (!chapter.getCourse().getInstructorId().equals(instructorId)) {
            throw new ForbiddenException("You can only manage lessons of your own courses");
        }
        return lesson;
    }

    private Course findPublishedCourse(String courseId) {
        Course course = findCourse(courseId);
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new ResourceNotFoundException("Published course not found with id: " + courseId);
        }
        return course;
    }

    private Chapter findChapterInCourse(String courseId, String chapterId) {
        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new ResourceNotFoundException("Chapter not found with id: " + chapterId));
        if (!chapter.getCourse().getId().equals(courseId)) {
            throw new ResourceNotFoundException("Chapter not found in course: " + courseId);
        }
        return chapter;
    }

    private Lesson findLessonInChapter(String courseId, String chapterId, String lessonId) {
        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found with id: " + lessonId));
        Chapter chapter = lesson.getChapter();
        if (!chapter.getId().equals(chapterId) || !chapter.getCourse().getId().equals(courseId)) {
            throw new ResourceNotFoundException("Lesson not found in chapter: " + chapterId);
        }
        return lesson;
    }

    private Course findCourse(String courseId) {
        return courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));
    }

    private Category findCategory(String categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + categoryId));
    }

    private SubCategory findSubCategoryOrNull(String subCategoryId, String categoryId) {
        if (subCategoryId == null || subCategoryId.isBlank()) {
            return null;
        }
        SubCategory subCategory = subCategoryRepository.findById(subCategoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Sub-category not found with id: " + subCategoryId));
        if (!subCategory.getCategory().getId().equals(categoryId)) {
            throw new BusinessException("Sub-category does not belong to the selected category");
        }
        return subCategory;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}
