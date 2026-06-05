package com.anouar.elearning.quiz.service;

import com.anouar.elearning.quiz.dto.*;

import java.util.List;

public interface QuizService {
    QuizResponse createQuiz(String teacherId, QuizCreateRequest request);

    QuizResponse updateQuiz(String teacherId, String quizId, QuizUpdateRequest request);

    void deleteQuiz(String teacherId, String quizId);

    QuizResponse setChrono(String teacherId, String quizId, ChronoRequest request);

    QuizResponse setBareme(String teacherId, String quizId, BaremeRequest request);

    QuestionResponse addQuestion(String teacherId, String quizId, QuestionRequest request);

    QuestionResponse updateQuestion(String teacherId, String quizId, String questionId, QuestionRequest request);

    void removeQuestion(String teacherId, String quizId, String questionId);

    List<QuestionResponse> generateQuestions(String teacherId, String quizId, AiGenerateRequest request);

    CourseAnalyticsResponse analyzeCourseDifficulties(String teacherId, String courseId);

    // Admin methods (bypass teacher ownership)

    QuizResponse createQuizByAdmin(QuizCreateRequest request);

    QuizResponse updateQuizByAdmin(String quizId, QuizUpdateRequest request);

    void deleteQuizByAdmin(String quizId);

    QuizResponse setChronoByAdmin(String quizId, ChronoRequest request);

    QuizResponse setBaremeByAdmin(String quizId, BaremeRequest request);

    QuestionResponse addQuestionByAdmin(String quizId, QuestionRequest request);

    QuestionResponse updateQuestionByAdmin(String quizId, String questionId, QuestionRequest request);

    void removeQuestionByAdmin(String quizId, String questionId);

    List<QuestionResponse> generateQuestionsByAdmin(String quizId, AiGenerateRequest request);

    CourseAnalyticsResponse analyzeCourseDifficultiesByAdmin(String courseId);

    QuizResponse getPublishedQuizByChapter(String learnerId, String chapterId);

    QuizResponse getTeacherQuizByChapter(String teacherId, String chapterId, String courseId);

    List<QuizResponse> getAdminQuizzesByChapter(String chapterId, String courseId);

    QuizSubmissionResponse submitQuiz(String learnerId, String quizId, QuizSubmitRequest request);

    List<QuizSubmissionResponse> getLearnerResults(String learnerId, String quizId);

    List<AIRecommendationResponse> getRemediation(String learnerId, String quizId);

    GlobalResultsResponse getGlobalResults();

    QuizResponse validateQuiz(String quizId);

    void deleteInappropriateQuiz(String quizId);
}


