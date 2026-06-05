package com.anouar.elearning.quiz.controller;

import com.anouar.elearning.quiz.dto.*;
import com.anouar.elearning.quiz.repository.QuizSubmissionRepository;
import com.anouar.elearning.quiz.service.QuizService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/quizzes")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final QuizService quizService;
    private final QuizSubmissionRepository quizSubmissionRepository;

    @GetMapping("/total-xp")
    public ResponseEntity<ApiResponse<TotalXpResponse>> getTotalXp() {
        long total = quizSubmissionRepository.totalXpSum();
        return ResponseEntity.ok(ApiResponse.success("Total XP retrieved!", new TotalXpResponse(total)));
    }

    @GetMapping("/global-results")
    public ResponseEntity<ApiResponse<GlobalResultsResponse>> getGlobalResults() {
        return ResponseEntity.ok(ApiResponse.success(
                "Global quiz results retrieved successfully!",
                quizService.getGlobalResults()
        ));
    }

    @PostMapping("/{quizId}/validate")
    public ResponseEntity<ApiResponse<QuizResponse>> validateQuiz(@PathVariable String quizId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Quiz validated successfully!",
                quizService.validateQuiz(quizId)
        ));
    }

    @DeleteMapping("/{quizId}/inappropriate")
    public ResponseEntity<ApiResponse<String>> deleteInappropriateQuiz(@PathVariable String quizId) {
        quizService.deleteInappropriateQuiz(quizId);
        return ResponseEntity.ok(ApiResponse.success("Inappropriate quiz deleted successfully!", quizId));
    }

    // --- Admin quiz CRUD (bypasses teacher ownership) ---

    @PostMapping
    public ResponseEntity<ApiResponse<QuizResponse>> createQuiz(@Valid @RequestBody QuizCreateRequest request) {
        QuizResponse quiz = quizService.createQuizByAdmin(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Quiz created successfully!", quiz));
    }

    @PutMapping("/{quizId}")
    public ResponseEntity<ApiResponse<QuizResponse>> updateQuiz(
            @PathVariable String quizId,
            @Valid @RequestBody QuizUpdateRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Quiz updated successfully!",
                quizService.updateQuizByAdmin(quizId, request)
        ));
    }

    @DeleteMapping("/{quizId}")
    public ResponseEntity<ApiResponse<String>> deleteQuiz(@PathVariable String quizId) {
        quizService.deleteQuizByAdmin(quizId);
        return ResponseEntity.ok(ApiResponse.success("Quiz deleted successfully!", quizId));
    }

    @PostMapping("/{quizId}/chrono")
    public ResponseEntity<ApiResponse<QuizResponse>> setChrono(
            @PathVariable String quizId,
            @Valid @RequestBody ChronoRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Quiz chrono updated successfully!",
                quizService.setChronoByAdmin(quizId, request)
        ));
    }

    @PostMapping("/{quizId}/bareme")
    public ResponseEntity<ApiResponse<QuizResponse>> setBareme(
            @PathVariable String quizId,
            @Valid @RequestBody BaremeRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Quiz passing score updated successfully!",
                quizService.setBaremeByAdmin(quizId, request)
        ));
    }

    @PostMapping("/{quizId}/questions")
    public ResponseEntity<ApiResponse<QuestionResponse>> addQuestion(
            @PathVariable String quizId,
            @Valid @RequestBody QuestionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Question added successfully!",
                quizService.addQuestionByAdmin(quizId, request)
        ));
    }

    @DeleteMapping("/{quizId}/questions/{questionId}")
    public ResponseEntity<ApiResponse<String>> deleteQuestion(
            @PathVariable String quizId,
            @PathVariable String questionId
    ) {
        quizService.removeQuestionByAdmin(quizId, questionId);
        return ResponseEntity.ok(ApiResponse.success("Question deleted successfully!", questionId));
    }

    @PostMapping("/{quizId}/ai-generate")
    public ResponseEntity<ApiResponse<List<QuestionResponse>>> generateQuestions(
            @PathVariable String quizId,
            @Valid @RequestBody AiGenerateRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "AI questions generated successfully!",
                quizService.generateQuestionsByAdmin(quizId, request)
        ));
    }

    @GetMapping("/course/{courseId}/analytics")
    public ResponseEntity<ApiResponse<CourseAnalyticsResponse>> analyzeCourse(@PathVariable String courseId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Course quiz analytics retrieved successfully!",
                quizService.analyzeCourseDifficultiesByAdmin(courseId)
        ));
    }

    @GetMapping("/chapter/{chapterId}")
    public ResponseEntity<ApiResponse<List<QuizResponse>>> getQuizzesByChapter(
            @PathVariable String chapterId,
            @RequestParam(required = false) String courseId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Quizzes retrieved successfully!",
                quizService.getAdminQuizzesByChapter(chapterId, courseId)
        ));
    }
}
