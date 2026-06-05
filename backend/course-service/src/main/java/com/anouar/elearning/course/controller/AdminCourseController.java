package com.anouar.elearning.course.controller;

import com.anouar.elearning.course.dto.*;
import com.anouar.elearning.course.repository.CourseEnrollmentRepository;
import com.anouar.elearning.course.security.SecurityUtils;
import com.anouar.elearning.course.service.CategoryService;
import com.anouar.elearning.course.service.CourseService;
import com.anouar.elearning.course.service.FileStorageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminCourseController {

    private final CourseService courseService;
    private final CategoryService categoryService;
    private final FileStorageService fileStorageService;
    private final CourseEnrollmentRepository courseEnrollmentRepository;

    @GetMapping("/courses")
    public ResponseEntity<ApiResponse<Page<CourseResponse>>> listCourses(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String tag,
            @PageableDefault(size = 12, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Courses retrieved successfully!",
                courseService.getAllCoursesForAdmin(keyword, tag, pageable)
        ));
    }

    @GetMapping("/courses/stats")
    public ResponseEntity<ApiResponse<CourseStatsResponse>> getCourseStats() {
        return ResponseEntity.ok(ApiResponse.success("Course stats retrieved successfully!", courseService.getCourseStats()));
    }

    @GetMapping("/courses/active-learners")
    public ResponseEntity<ApiResponse<PlatformStatsResponse>> getActiveLearners() {
        long count = courseEnrollmentRepository.countDistinctActiveLearners();
        return ResponseEntity.ok(ApiResponse.success("Active learners count retrieved!", new PlatformStatsResponse(count)));
    }

    @GetMapping("/courses/{courseId}")
    public ResponseEntity<ApiResponse<CourseResponse>> getCourse(@PathVariable String courseId) {
        return ResponseEntity.ok(ApiResponse.success("Course retrieved successfully!", courseService.getAnyCourse(courseId, SecurityUtils.currentUserIdOrNull())));
    }

    @PostMapping("/courses/{courseId}/approve")
    public ResponseEntity<ApiResponse<CourseResponse>> approveCourse(@PathVariable String courseId) {
        return ResponseEntity.ok(ApiResponse.success("Course approved successfully!", courseService.approveCourse(courseId)));
    }

    @PostMapping("/courses/{courseId}/reject")
    public ResponseEntity<Void> rejectCourse(
            @PathVariable String courseId,
            @RequestBody(required = false) RejectCourseRequest request
    ) {
        courseService.rejectCourse(courseId, request != null ? request.getReason() : null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/courses")
    public ResponseEntity<ApiResponse<CourseResponse>> createCourse(@Valid @RequestBody CourseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Course created successfully!", courseService.createCourseByAdmin(request)));
    }

    @PutMapping("/courses/{courseId}")
    public ResponseEntity<ApiResponse<CourseResponse>> updateCourse(
            @PathVariable String courseId,
            @Valid @RequestBody CourseRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Course updated successfully!",
                courseService.updateCourseByAdmin(courseId, request)
        ));
    }

    @DeleteMapping("/courses/{courseId}")
    public ResponseEntity<ApiResponse<String>> deleteCourse(@PathVariable String courseId) {
        courseService.deleteCourseByAdmin(courseId);
        return ResponseEntity.ok(ApiResponse.success("Course removed by administrator!", courseId));
    }

    @PostMapping("/categories")
    public ResponseEntity<ApiResponse<CategoryResponse>> createCategory(@Valid @RequestBody CategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Category created successfully!", categoryService.createCategory(request)));
    }

    @PutMapping("/categories/{categoryId}")
    public ResponseEntity<ApiResponse<CategoryResponse>> updateCategory(
            @PathVariable String categoryId,
            @Valid @RequestBody CategoryRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Category updated successfully!",
                categoryService.updateCategory(categoryId, request)
        ));
    }

    @DeleteMapping("/categories/{categoryId}")
    public ResponseEntity<ApiResponse<String>> deleteCategory(@PathVariable String categoryId) {
        categoryService.deleteCategory(categoryId);
        return ResponseEntity.ok(ApiResponse.success("Category deleted successfully!", categoryId));
    }

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> listCategories(@RequestParam(required = false) String search) {
        return ResponseEntity.ok(ApiResponse.success("Categories retrieved successfully!", categoryService.listCategories(search)));
    }

    @PostMapping("/sub-categories")
    public ResponseEntity<ApiResponse<SubCategoryResponse>> createSubCategory(@Valid @RequestBody SubCategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Sub-category created successfully!", categoryService.createSubCategory(request)));
    }

    @PutMapping("/sub-categories/{subCategoryId}")
    public ResponseEntity<ApiResponse<SubCategoryResponse>> updateSubCategory(
            @PathVariable String subCategoryId,
            @Valid @RequestBody SubCategoryRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Sub-category updated successfully!",
                categoryService.updateSubCategory(subCategoryId, request)
        ));
    }

    @DeleteMapping("/sub-categories/{subCategoryId}")
    public ResponseEntity<ApiResponse<String>> deleteSubCategory(@PathVariable String subCategoryId) {
        categoryService.deleteSubCategory(subCategoryId);
        return ResponseEntity.ok(ApiResponse.success("Sub-category deleted successfully!", subCategoryId));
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

    // --- Chapter management (admin bypasses instructor ownership) ---

    @PostMapping("/courses/{courseId}/chapters")
    public ResponseEntity<ApiResponse<ChapterResponse>> createChapter(
            @PathVariable String courseId,
            @Valid @RequestBody ChapterRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Chapter created successfully!",
                courseService.createChapterByAdmin(courseId, request)
        ));
    }

    @PutMapping("/courses/{courseId}/chapters/{chapterId}")
    public ResponseEntity<ApiResponse<ChapterResponse>> updateChapter(
            @PathVariable String courseId,
            @PathVariable String chapterId,
            @Valid @RequestBody ChapterRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Chapter updated successfully!",
                courseService.updateChapterByAdmin(courseId, chapterId, request)
        ));
    }

    @DeleteMapping("/courses/{courseId}/chapters/{chapterId}")
    public ResponseEntity<ApiResponse<String>> deleteChapter(
            @PathVariable String courseId,
            @PathVariable String chapterId
    ) {
        courseService.deleteChapterByAdmin(courseId, chapterId);
        return ResponseEntity.ok(ApiResponse.success("Chapter deleted successfully!", chapterId));
    }

    // --- Lesson management (admin bypasses instructor ownership) ---

    @PostMapping("/courses/{courseId}/chapters/{chapterId}/lessons")
    public ResponseEntity<ApiResponse<LessonResponse>> createLesson(
            @PathVariable String courseId,
            @PathVariable String chapterId,
            @Valid @RequestBody LessonRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Lesson created successfully!",
                courseService.createLessonByAdmin(courseId, chapterId, request)
        ));
    }

    @PutMapping("/courses/{courseId}/chapters/{chapterId}/lessons/{lessonId}")
    public ResponseEntity<ApiResponse<LessonResponse>> updateLesson(
            @PathVariable String courseId,
            @PathVariable String chapterId,
            @PathVariable String lessonId,
            @Valid @RequestBody LessonRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Lesson updated successfully!",
                courseService.updateLessonByAdmin(courseId, chapterId, lessonId, request)
        ));
    }

    @DeleteMapping("/courses/{courseId}/chapters/{chapterId}/lessons/{lessonId}")
    public ResponseEntity<ApiResponse<String>> deleteLesson(
            @PathVariable String courseId,
            @PathVariable String chapterId,
            @PathVariable String lessonId
    ) {
        courseService.deleteLessonByAdmin(courseId, chapterId, lessonId);
        return ResponseEntity.ok(ApiResponse.success("Lesson deleted successfully!", lessonId));
    }

    @PutMapping("/courses/{courseId}/chapters/{chapterId}/lessons/order")
    public ResponseEntity<ApiResponse<List<LessonResponse>>> reorderLessons(
            @PathVariable String courseId,
            @PathVariable String chapterId,
            @Valid @RequestBody LessonOrderRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Lessons reordered successfully!",
                courseService.reorderLessonsByAdmin(courseId, chapterId, request)
        ));
    }

    @PostMapping("/upload/thumbnail")
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadThumbnail(@RequestParam("file") MultipartFile file) {
        try {
            String url = fileStorageService.storeFile(file, "thumbnails");
            return ResponseEntity.ok(ApiResponse.success("Thumbnail uploaded!", Map.of("url", url)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Upload failed: " + e.getMessage()));
        }
    }

    @PostMapping("/upload/video")
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadVideo(@RequestParam("file") MultipartFile file) {
        try {
            String url = fileStorageService.storeFile(file, "videos");
            return ResponseEntity.ok(ApiResponse.success("Video uploaded!", Map.of("url", url)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Upload failed: " + e.getMessage()));
        }
    }

    @PostMapping("/upload/pdf")
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadPdf(@RequestParam("file") MultipartFile file) {
        try {
            String url = fileStorageService.storeFile(file, "pdfs");
            return ResponseEntity.ok(ApiResponse.success("PDF uploaded!", Map.of("url", url)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Upload failed: " + e.getMessage()));
        }
    }
}
