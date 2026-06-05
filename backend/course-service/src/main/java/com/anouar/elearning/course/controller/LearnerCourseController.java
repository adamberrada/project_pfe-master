package com.anouar.elearning.course.controller;

import com.anouar.elearning.course.dto.*;
import com.anouar.elearning.course.entity.LessonProgress;
import com.anouar.elearning.course.security.SecurityUtils;
import com.anouar.elearning.course.service.CertificateService;
import com.anouar.elearning.course.service.CourseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/learner")
@RequiredArgsConstructor
@PreAuthorize("hasRole('LEARNER')")
public class LearnerCourseController {

    private final CourseService courseService;
    private final CertificateService certificateService;

    @GetMapping("/courses")
    public ResponseEntity<ApiResponse<Page<CourseResponse>>> getMyCourses(
            @PageableDefault(size = 12, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Learner courses retrieved successfully!",
                courseService.getLearnerCourses(SecurityUtils.currentUser().id(), pageable)
        ));
    }

    @PostMapping("/courses/{courseId}/enrollment")
    public ResponseEntity<ApiResponse<CourseResponse>> enroll(@PathVariable String courseId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Learner enrolled successfully!",
                courseService.enrollCourse(SecurityUtils.currentUser().id(), courseId)
        ));
    }

    @PostMapping("/lessons/{lessonId}/complete")
    public ResponseEntity<ApiResponse<ProgressResponse>> completeLesson(@PathVariable String lessonId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Lesson marked as completed!",
                courseService.completeLesson(SecurityUtils.currentUser().id(), lessonId)
        ));
    }

    @PostMapping("/courses/{courseId}/favorites")
    public ResponseEntity<ApiResponse<CourseResponse>> addFavorite(@PathVariable String courseId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Course added to favorites!",
                courseService.addFavorite(SecurityUtils.currentUser().id(), courseId)
        ));
    }

    @PostMapping("/courses/{courseId}/reviews")
    public ResponseEntity<ApiResponse<ReviewResponse>> reviewCourse(
            @PathVariable String courseId,
            @Valid @RequestBody ReviewRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Course reviewed successfully!",
                courseService.reviewCourse(SecurityUtils.currentUser().id(), courseId, request)
        ));
    }

    @PutMapping("/courses/{courseId}/reviews/{reviewId}")
    public ResponseEntity<ApiResponse<ReviewResponse>> updateReview(
            @PathVariable String courseId,
            @PathVariable String reviewId,
            @Valid @RequestBody ReviewRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Review updated successfully!",
                courseService.updateReview(SecurityUtils.currentUser().id(), reviewId, request)
        ));
    }

    @DeleteMapping("/courses/{courseId}/reviews/{reviewId}")
    public ResponseEntity<ApiResponse<Void>> deleteReview(
            @PathVariable String courseId,
            @PathVariable String reviewId
    ) {
        courseService.deleteReview(SecurityUtils.currentUser().id(), reviewId);
        return ResponseEntity.ok(ApiResponse.success("Review deleted successfully!", null));
    }

    @DeleteMapping("/courses/{courseId}/enrollment")
    public ResponseEntity<ApiResponse<String>> unenroll(@PathVariable String courseId) {
        courseService.unenroll(SecurityUtils.currentUser().id(), courseId);
        return ResponseEntity.ok(ApiResponse.success("Learner unenrolled successfully!", courseId));
    }

    @GetMapping("/courses/{courseId}/progress")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getCourseProgress(@PathVariable String courseId) {
        String learnerId = SecurityUtils.currentUser().id();
        double progress = courseService.getLearnerCourseProgress(learnerId, courseId);
        boolean canReview = courseService.canReviewCourse(learnerId, courseId);
        return ResponseEntity.ok(ApiResponse.success("Progress retrieved!",
                Map.of("progress", progress, "canReview", canReview)));
    }

    @GetMapping("/courses/{courseId}/lessons/progress")
    public ResponseEntity<ApiResponse<List<LessonProgress>>> getLessonProgress(@PathVariable String courseId) {
        String learnerId = SecurityUtils.currentUser().id();
        List<LessonProgress> progressList = courseService.getLessonProgress(learnerId, courseId);
        return ResponseEntity.ok(ApiResponse.success("Lesson progress retrieved!", progressList));
    }

    @GetMapping("/courses/{courseId}/certificate")
    public ResponseEntity<byte[]> getCertificate(@PathVariable String courseId) throws Exception {
        String learnerId = SecurityUtils.currentUser().id();

        boolean completed = courseService.isCourseCompleted(learnerId, courseId);
        if (!completed) return ResponseEntity.status(403).build();

        CourseResponse course = courseService.getLearnerCourse(learnerId, courseId);

        byte[] pdf = certificateService.generateCertificate(
            SecurityUtils.currentUser().name(), course.getTitle(), LocalDate.now());

        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION,
                "attachment; filename=\"certificate-" + courseId + ".pdf\"")
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdf);
    }
}
