package com.anouar.elearning.course.controller;

import com.anouar.elearning.course.dto.ApiResponse;
import com.anouar.elearning.course.dto.CategoryResponse;
import com.anouar.elearning.course.dto.CourseResponse;
import com.anouar.elearning.course.dto.ReviewResponse;
import com.anouar.elearning.course.dto.SubCategoryResponse;
import com.anouar.elearning.course.entity.CourseLevel;
import com.anouar.elearning.course.security.SecurityUtils;
import com.anouar.elearning.course.service.CategoryService;
import com.anouar.elearning.course.service.CourseService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicCourseController {

    private final CourseService courseService;
    private final CategoryService categoryService;

    @GetMapping("/courses")
    public ResponseEntity<ApiResponse<Page<CourseResponse>>> browseCourses(
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String subCategoryId,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) CourseLevel level,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false, defaultValue = "popularity") String sortBy,
            @PageableDefault(size = 12, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        String learnerId = SecurityUtils.currentUserIdOrNull();
        if (keyword != null || tag != null || categoryId != null || subCategoryId != null
                || level != null || minPrice != null || maxPrice != null || !"popularity".equals(sortBy)) {
            return ResponseEntity.ok(ApiResponse.success(
                    "Published courses retrieved successfully!",
                    courseService.searchPublishedCourses(keyword, tag, categoryId, subCategoryId,
                            level, minPrice, maxPrice, sortBy, learnerId, pageable)
            ));
        }
        return ResponseEntity.ok(ApiResponse.success(
                "Published courses retrieved successfully!",
                courseService.browsePublishedCourses(categoryId, subCategoryId, keyword, tag, learnerId, pageable)
        ));
    }

    @GetMapping("/courses/recommended")
    public ResponseEntity<ApiResponse<List<CourseResponse>>> getRecommendedCourses() {
        return ResponseEntity.ok(ApiResponse.success(
                "Recommended courses retrieved successfully!",
                courseService.getRecommendedCourses(SecurityUtils.currentUserIdOrNull())
        ));
    }

    @GetMapping("/courses/search")
    public ResponseEntity<ApiResponse<List<CourseResponse>>> searchCourses(@RequestParam String q) {
        return ResponseEntity.ok(ApiResponse.success(
                "Search results retrieved successfully!",
                courseService.searchCourses(q)
        ));
    }

    @GetMapping("/courses/suggestions")
    public ResponseEntity<ApiResponse<List<String>>> getSuggestions(@RequestParam String q) {
        return ResponseEntity.ok(ApiResponse.success(
                "Suggestions retrieved successfully!",
                courseService.searchSuggestions(q)
        ));
    }

    @GetMapping("/courses/{courseId}")
    public ResponseEntity<ApiResponse<CourseResponse>> getCourse(@PathVariable String courseId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Course retrieved successfully!",
                courseService.getPublishedCourse(courseId, SecurityUtils.currentUserIdOrNull())
        ));
    }

    @GetMapping("/courses/{courseId}/outline")
    public ResponseEntity<ApiResponse<CourseResponse>> getCourseOutline(@PathVariable String courseId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Course outline retrieved successfully!",
                courseService.getPublishedCourse(courseId, SecurityUtils.currentUserIdOrNull())
        ));
    }

    @GetMapping("/courses/{courseId}/reviews")
    public ResponseEntity<ApiResponse<List<ReviewResponse>>> getCourseReviews(@PathVariable String courseId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Course reviews retrieved successfully!",
                courseService.getCourseReviews(courseId)
        ));
    }

    @GetMapping("/courses/{courseId}/reviews/average")
    public ResponseEntity<ApiResponse<Double>> getAverageRating(@PathVariable String courseId) {
        double avg = courseService.getAverageRating(courseId);
        return ResponseEntity.ok(ApiResponse.success(
                "Average rating retrieved successfully!",
                Math.round(avg * 10.0) / 10.0
        ));
    }

    @GetMapping("/courses/{courseId}/progress")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getLearnerProgress(@PathVariable String courseId) {
        String learnerId = SecurityUtils.currentUserIdOrNull();
        if (learnerId == null) {
            return ResponseEntity.ok(ApiResponse.success("Progress retrieved!", Map.of("progress", 0.0, "canReview", false)));
        }
        double progress = courseService.getLearnerCourseProgress(learnerId, courseId);
        boolean canReview = courseService.canReviewCourse(learnerId, courseId);
        return ResponseEntity.ok(ApiResponse.success("Progress retrieved!",
                Map.of("progress", progress, "canReview", canReview)));
    }

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> listCategories(@RequestParam(required = false) String search) {
        return ResponseEntity.ok(ApiResponse.success(
                "Categories retrieved successfully!",
                categoryService.listCategories(search)
        ));
    }

    @GetMapping("/sub-categories")
    public ResponseEntity<ApiResponse<List<SubCategoryResponse>>> listSubCategories(
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Sub-categories retrieved successfully!",
                categoryService.listSubCategories(categoryId, search)
        ));
    }
}
