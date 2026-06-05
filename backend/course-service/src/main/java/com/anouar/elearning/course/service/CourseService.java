package com.anouar.elearning.course.service;

import com.anouar.elearning.course.dto.*;
import com.anouar.elearning.course.entity.*;
import com.anouar.elearning.course.exception.BusinessException;
import com.anouar.elearning.course.exception.ForbiddenException;
import com.anouar.elearning.course.exception.ResourceNotFoundException;
import com.anouar.elearning.course.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CourseService {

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

    @Transactional
    public void deleteCourseByTeacher(String instructorId, String courseId) {
        Course course = findOwnedCourse(instructorId, courseId);
        courseRepository.delete(course);
    }

    @Transactional
    public void deleteCourseByAdmin(String courseId) {
        courseRepository.delete(findCourse(courseId));
    }

    // --- Admin chapter/lesson management (bypasses instructor ownership) ---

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

    @Transactional
    public ChapterResponse updateChapterByAdmin(String courseId, String chapterId, ChapterRequest request) {
        Chapter chapter = findChapterInCourse(courseId, chapterId);
        chapter.setTitle(request.getTitle());
        chapter.setDescription(request.getDescription());
        chapter.setOrderIndex(request.getOrderIndex());
        return mapper.toChapterResponse(chapterRepository.save(chapter));
    }

    @Transactional
    public void deleteChapterByAdmin(String courseId, String chapterId) {
        chapterRepository.delete(findChapterInCourse(courseId, chapterId));
    }

    @Transactional
    public LessonResponse createLessonByAdmin(String courseId, String chapterId, LessonRequest request) {
        Chapter chapter = findChapterInCourse(courseId, chapterId);
        validateLessonPayload(request);
        Lesson lesson = Lesson.builder()
                .title(request.getTitle())
                .type(request.getType())
                .videoUrl(request.getVideoUrl())
                .externalUrl(request.getExternalUrl())
                .textContent(request.getTextContent())
                .orderIndex(request.getOrderIndex())
                .chapter(chapter)
                .build();
        return mapper.toLessonResponse(lessonRepository.save(lesson));
    }

    @Transactional
    public LessonResponse updateLessonByAdmin(String courseId, String chapterId, String lessonId, LessonRequest request) {
        Lesson lesson = findLessonInChapter(courseId, chapterId, lessonId);
        validateLessonPayload(request);
        lesson.setTitle(request.getTitle());
        lesson.setType(request.getType());
        lesson.setVideoUrl(request.getVideoUrl());
        lesson.setExternalUrl(request.getExternalUrl());
        lesson.setTextContent(request.getTextContent());
        lesson.setOrderIndex(request.getOrderIndex());
        return mapper.toLessonResponse(lessonRepository.save(lesson));
    }

    @Transactional
    public void deleteLessonByAdmin(String courseId, String chapterId, String lessonId) {
        lessonRepository.delete(findLessonInChapter(courseId, chapterId, lessonId));
    }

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

    @Transactional
    public CourseResponse archiveCourse(String instructorId, String courseId) {
        Course course = findOwnedCourse(instructorId, courseId);
        course.setStatus(CourseStatus.ARCHIVED);
        return mapper.toCourseResponse(courseRepository.save(course));
    }

    @Transactional
    public CourseResponse approveCourse(String courseId) {
        Course course = findCourse(courseId);
        if (course.getStatus() != CourseStatus.SUBMITTED) {
            throw new BusinessException("Only submitted courses can be approved");
        }
        course.setStatus(CourseStatus.PUBLISHED);
        return mapper.toCourseResponse(courseRepository.save(course));
    }

    @Transactional
    public CourseResponse rejectCourse(String courseId, String reason) {
        Course course = findCourse(courseId);
        if (course.getStatus() != CourseStatus.SUBMITTED) {
            throw new BusinessException("Only submitted courses can be rejected");
        }
        course.setStatus(CourseStatus.REJECTED);
        return mapper.toCourseResponse(courseRepository.save(course));
    }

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

    public CourseResponse getTeacherCourse(String instructorId, String courseId) {
        return enrichWithReviews(enrichWithRating(mapper.toCourseResponse(findOwnedCourse(instructorId, courseId))));
    }

    public List<CourseResponse> getAllCoursesForAdmin(String keyword, String tag) {
        return enrichWithRatings(mapper.toCourseResponses(courseRepository.search(blankToNull(keyword), blankToNull(tag), null)));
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

    public List<CourseResponse> getLearnerCourses(String learnerId) {
        List<Course> courses = enrollmentRepository.findByLearnerIdAndActiveTrue(learnerId)
                .stream()
                .map(CourseEnrollment::getCourse)
                .toList();
        return enrichWithFavorites(enrichWithRatings(enrichWithReviews(mapper.toCourseResponses(courses))), learnerId);
    }

    public CourseResponse getPublishedCourse(String courseId, String learnerId) {
        Course course = findCourse(courseId);
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new ResourceNotFoundException("Published course not found with id: " + courseId);
        }
        return enrichWithProgress(
            enrichWithReviews(enrichWithRating(enrichWithFavorite(mapper.toCourseResponse(course), learnerId))),
            learnerId);
    }

    public CourseResponse getAnyCourse(String courseId, String learnerId) {
        return enrichWithProgress(
            enrichWithReviews(enrichWithRating(enrichWithFavorite(mapper.toCourseResponse(findCourse(courseId)), learnerId))),
            learnerId);
    }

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

    @Transactional
    public ChapterResponse updateChapter(String instructorId, String courseId, String chapterId, ChapterRequest request) {
        Chapter chapter = findOwnedChapter(instructorId, courseId, chapterId);
        chapter.setTitle(request.getTitle());
        chapter.setDescription(request.getDescription());
        chapter.setOrderIndex(request.getOrderIndex());
        return mapper.toChapterResponse(chapterRepository.save(chapter));
    }

    @Transactional
    public void deleteChapter(String instructorId, String courseId, String chapterId) {
        chapterRepository.delete(findOwnedChapter(instructorId, courseId, chapterId));
    }

    @Transactional
    public LessonResponse createLesson(String instructorId, String courseId, String chapterId, LessonRequest request) {
        Chapter chapter = findOwnedChapter(instructorId, courseId, chapterId);
        validateLessonPayload(request);
        Lesson lesson = Lesson.builder()
                .title(request.getTitle())
                .type(request.getType())
                .videoUrl(request.getVideoUrl())
                .externalUrl(request.getExternalUrl())
                .textContent(request.getTextContent())
                .orderIndex(request.getOrderIndex())
                .chapter(chapter)
                .build();
        return mapper.toLessonResponse(lessonRepository.save(lesson));
    }

    @Transactional
    public LessonResponse updateLesson(String instructorId, String courseId, String chapterId, String lessonId, LessonRequest request) {
        Lesson lesson = findOwnedLesson(instructorId, courseId, chapterId, lessonId);
        validateLessonPayload(request);
        lesson.setTitle(request.getTitle());
        lesson.setType(request.getType());
        lesson.setVideoUrl(request.getVideoUrl());
        lesson.setExternalUrl(request.getExternalUrl());
        lesson.setTextContent(request.getTextContent());
        lesson.setOrderIndex(request.getOrderIndex());
        return mapper.toLessonResponse(lessonRepository.save(lesson));
    }

    @Transactional
    public void deleteLesson(String instructorId, String courseId, String chapterId, String lessonId) {
        lessonRepository.delete(findOwnedLesson(instructorId, courseId, chapterId, lessonId));
    }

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
                .orElse(LessonProgress.builder().learnerId(learnerId).lesson(lesson).build());
        progress.setCompleted(true);
        progress.setCompletedAt(LocalDateTime.now());
        progressRepository.save(progress);

        return buildProgressResponse(learnerId, lesson, progress);
    }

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

    @Transactional
    public CourseResponse enrollCourse(String learnerId, String courseId) {
        Course course = findPublishedCourse(courseId);
        ensureActiveEnrollment(learnerId, course);
        return enrichWithReviews(enrichWithRating(mapper.toCourseResponse(course)));
    }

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
            case "price-asc" -> Comparator.comparingDouble(r -> r.getPrice().doubleValue());
            case "price-desc" -> Comparator.comparingDouble(r -> r.getPrice().doubleValue());
            case "newest" -> Comparator.comparing(CourseResponse::getCreatedAt).reversed();
            case "popularity" ->
                    Comparator.<CourseResponse>comparingInt(r -> r.getRatingCount() != null ? r.getRatingCount() : 0).reversed()
                            .thenComparingDouble(r -> r.getAverageRating() != null ? r.getAverageRating() : 0.0);
            default -> Comparator.comparing(CourseResponse::getTitle);
        };
        responses.sort(comparator);
        return responses;
    }

    public List<String> searchSuggestions(String keyword) {
        if (keyword == null || keyword.isBlank()) return List.of();
        return courseRepository.searchSuggestions(keyword).stream().limit(5).toList();
    }

    // ======================== REVIEWS ========================

    public List<ReviewResponse> getCourseReviews(String courseId) {
        Course course = findCourse(courseId);
        return reviewRepository.findByCourseId(course.getId())
                .stream().map(mapper::toReviewResponse).toList();
    }

    public double getLearnerCourseProgress(String learnerId, String courseId) {
        int totalLessons = lessonRepository.countByChapterCourseId(courseId);
        if (totalLessons == 0) return 0;
        int completed = progressRepository.countByLearnerIdAndLessonChapterCourseIdAndCompletedTrue(learnerId, courseId);
        return (completed * 100.0) / totalLessons;
    }

    public boolean canReviewCourse(String learnerId, String courseId) {
        double progress = getLearnerCourseProgress(learnerId, courseId);
        return progress >= 80.0;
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
        return response;
    }

    private CourseResponse enrichWithReviews(CourseResponse response) {
        List<CourseReview> reviews = reviewRepository.findByCourseId(response.getId());
        response.setReviews(reviews.stream().map(mapper::toReviewResponse).toList());
        return response;
    }

    private List<CourseResponse> enrichWithRatings(List<CourseResponse> responses) {
        responses.forEach(this::enrichWithRating);
        return responses;
    }

    private List<CourseResponse> enrichWithReviews(List<CourseResponse> responses) {
        responses.forEach(this::enrichWithReviews);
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
        switch (request.getType()) {
            case VIDEO -> {
                if (request.getVideoUrl() == null || request.getVideoUrl().isBlank()) {
                    throw new BusinessException("A VIDEO lesson requires videoUrl");
                }
            }
            case EXTERNAL_LINK -> {
                if (request.getExternalUrl() == null || request.getExternalUrl().isBlank()) {
                    throw new BusinessException("An EXTERNAL_LINK lesson requires externalUrl");
                }
            }
            case TEXT -> {
                if (request.getTextContent() == null || request.getTextContent().isBlank()) {
                    throw new BusinessException("A TEXT lesson requires textContent");
                }
            }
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
