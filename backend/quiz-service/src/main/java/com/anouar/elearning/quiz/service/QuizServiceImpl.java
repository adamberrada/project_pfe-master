package com.anouar.elearning.quiz.service;

import com.anouar.elearning.quiz.dto.*;
import com.anouar.elearning.quiz.entity.*;
import com.anouar.elearning.quiz.exception.BusinessException;
import com.anouar.elearning.quiz.exception.ForbiddenException;
import com.anouar.elearning.quiz.exception.ResourceNotFoundException;
import com.anouar.elearning.quiz.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class QuizServiceImpl implements QuizService {

    private final QuizRepository quizRepository;
    private final QuestionRepository questionRepository;
    private final AnswerOptionRepository optionRepository;
    private final QuizSubmissionRepository submissionRepository;
    private final SubmissionAnswerRepository submissionAnswerRepository;
    private final LearnerScoreRepository learnerScoreRepository;
    private final AIRecommendationRepository recommendationRepository;
    private final QuizMapper mapper;
    private final RestTemplate restTemplate;

    @Value("${elearning.ai.url}")
    private String aiUrl;

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuizResponse createQuiz(String teacherId, QuizCreateRequest request) {
        Quiz quiz = Quiz.builder()
                .courseId(request.getCourseId())
                .chapterId(request.getChapterId())
                .title(request.getTitle())
                .description(request.getDescription())
                .timeLimitInMinutes(request.getTimeLimitInMinutes())
                .passingScore(request.getPassingScore())
                .status(QuizStatus.DRAFT)
                .createdBy(teacherId)
                .build();
        return mapper.toQuizResponse(quizRepository.save(quiz), true);
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuizResponse updateQuiz(String teacherId, String quizId, QuizUpdateRequest request) {
        Quiz quiz = findOwnedQuiz(teacherId, quizId);
        quiz.setTitle(request.getTitle());
        quiz.setDescription(request.getDescription());
        return mapper.toQuizResponse(quizRepository.save(quiz), true);
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public void deleteQuiz(String teacherId, String quizId) {
        quizRepository.delete(findOwnedQuiz(teacherId, quizId));
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuizResponse setChrono(String teacherId, String quizId, ChronoRequest request) {
        Quiz quiz = findOwnedQuiz(teacherId, quizId);
        quiz.setTimeLimitInMinutes(request.getTimeLimitInMinutes());
        return mapper.toQuizResponse(quizRepository.save(quiz), true);
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuizResponse setBareme(String teacherId, String quizId, BaremeRequest request) {
        Quiz quiz = findOwnedQuiz(teacherId, quizId);
        validatePassingScore(request.getPassingScore(), mapper.totalPoints(quiz));
        quiz.setPassingScore(request.getPassingScore());
        return mapper.toQuizResponse(quizRepository.save(quiz), true);
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuestionResponse addQuestion(String teacherId, String quizId, QuestionRequest request) {
        Quiz quiz = findOwnedQuiz(teacherId, quizId);
        validateQuestionRequest(request);

        Question question = Question.builder()
                .quiz(quiz)
                .text(request.getText())
                .points(request.getPoints())
                .orderIndex(request.getOrderIndex())
                .build();

        Question savedQuestion = questionRepository.save(question);
        List<AnswerOption> options = request.getOptions().stream()
                .map(option -> AnswerOption.builder()
                        .question(savedQuestion)
                        .text(option.getText())
                        .correct(option.isCorrect())
                        .build())
                .toList();
        savedQuestion.setOptions(optionRepository.saveAll(options));
        quiz.getQuestions().add(savedQuestion);
        if (quiz.getStatus() == QuizStatus.PUBLISHED) {
            validatePassingScore(quiz.getPassingScore(), mapper.totalPoints(quiz));
        }
        return mapper.toQuestionResponse(savedQuestion, true);
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public void removeQuestion(String teacherId, String quizId, String questionId) {
        Quiz quiz = findOwnedQuiz(teacherId, quizId);
        Question question = findQuestion(questionId);
        if (!question.getQuiz().getId().equals(quizId)) {
            throw new ResourceNotFoundException("Question not found in this quiz");
        }
        quiz.getQuestions().remove(question);
        questionRepository.delete(question);
        if (quiz.getStatus() == QuizStatus.PUBLISHED) {
            validatePassingScore(quiz.getPassingScore(), mapper.totalPoints(quiz));
        }
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public List<QuestionResponse> generateQuestions(String teacherId, String quizId, AiGenerateRequest request) {
        Quiz quiz = findOwnedQuiz(teacherId, quizId);
        List<QuestionAiTemplate> aiQuestions = fetchAiQuestions(request);
        int startIndex = quiz.getQuestions().size();
        List<QuestionResponse> generated = new ArrayList<>();
        for (int i = 0; i < aiQuestions.size(); i++) {
            QuestionAiTemplate q = aiQuestions.get(i);
            QuestionRequest questionRequest = QuestionRequest.builder()
                    .text(q.text())
                    .points(q.points())
                    .orderIndex(startIndex + i)
                    .options(q.options().stream()
                            .map(o -> OptionRequest.builder().text(o.text()).correct(o.isCorrect()).build())
                            .toList())
                    .build();
            generated.add(addQuestion(teacherId, quizId, questionRequest));
        }
        return generated;
    }

    @Override
    public CourseAnalyticsResponse analyzeCourseDifficulties(String teacherId, String courseId) {
        List<Quiz> quizzes = quizRepository.findByCourseId(courseId);
        List<QuizSubmission> submissions = submissionRepository.findByQuizCourseId(courseId);
        List<SubmissionAnswer> answers = submissionAnswerRepository.findBySubmissionQuizCourseId(courseId);

        return buildCourseAnalytics(courseId, quizzes.size(), submissions, answers);
    }

    @Override
    @Cacheable(value = "quizzes", key = "#chapterId")
    public QuizResponse getPublishedQuizByChapter(String learnerId, String chapterId) {
        Quiz quiz = quizRepository.findFirstByChapterIdAndStatus(chapterId, QuizStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published quiz not found for chapter: " + chapterId));
        return mapper.toQuizResponse(quiz, false);
    }

    @Override
    public QuizResponse getTeacherQuizByChapter(String teacherId, String chapterId, String courseId) {
        Quiz quiz = (courseId != null
                ? quizRepository.findByChapterIdAndCourseIdAndCreatedBy(chapterId, courseId, teacherId)
                : quizRepository.findByChapterIdAndCreatedBy(chapterId, teacherId))
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found for chapter: " + chapterId));
        return mapper.toQuizResponse(quiz, true);
    }

    @Override
    public List<QuizResponse> getAdminQuizzesByChapter(String chapterId, String courseId) {
        List<Quiz> quizzes = courseId != null
                ? quizRepository.findByChapterIdAndCourseId(chapterId, courseId)
                : quizRepository.findByChapterId(chapterId);
        return mapper.toQuizResponses(quizzes, true);
    }

    @Override
    @CacheEvict(value = {"quizzes", "quiz_results"}, allEntries = true)
    @Transactional
    public QuizSubmissionResponse submitQuiz(String learnerId, String quizId, QuizSubmitRequest request) {
        Quiz quiz = findQuiz(quizId);
        if (quiz.getStatus() != QuizStatus.PUBLISHED) {
            throw new BusinessException("Only published quizzes can be submitted");
        }

        Map<String, AnswerRequest> answersByQuestion = request.getAnswers().stream()
                .collect(Collectors.toMap(AnswerRequest::getQuestionId, Function.identity(), (first, second) -> second));

        QuizSubmission submission = QuizSubmission.builder()
                .quiz(quiz)
                .learnerId(learnerId)
                .scoreObtained(0)
                .maxScore(mapper.totalPoints(quiz))
                .passed(false)
                .build();
        QuizSubmission savedSubmission = submissionRepository.save(submission);

        int score = 0;
        List<SubmissionAnswer> submissionAnswers = new ArrayList<>();
        List<Question> missedQuestions = new ArrayList<>();

        for (Question question : quiz.getQuestions()) {
            AnswerRequest answerRequest = answersByQuestion.get(question.getId());
            if (answerRequest == null) {
                missedQuestions.add(question);
                continue;
            }

            AnswerOption selectedOption = question.getOptions().stream()
                    .filter(option -> option.getId().equals(answerRequest.getOptionId()))
                    .findFirst()
                    .orElseThrow(() -> new BusinessException("Selected option does not belong to question: " + question.getId()));

            boolean correct = selectedOption.isCorrect();
            int pointsAwarded = correct ? question.getPoints() : 0;
            if (correct) {
                score += question.getPoints();
            } else {
                missedQuestions.add(question);
            }

            submissionAnswers.add(SubmissionAnswer.builder()
                    .submission(savedSubmission)
                    .question(question)
                    .selectedOption(selectedOption)
                    .correct(correct)
                    .pointsAwarded(pointsAwarded)
                    .build());
        }

        savedSubmission.setScoreObtained(score);
        savedSubmission.setPassed(score >= quiz.getPassingScore());
        savedSubmission.setAnswers(submissionAnswerRepository.saveAll(submissionAnswers));
        QuizSubmission finalSubmission = submissionRepository.save(savedSubmission);
        updateLearnerScore(learnerId, quiz, finalSubmission);

        if (!missedQuestions.isEmpty() || !finalSubmission.isPassed()) {
            generateRemediation(learnerId, quiz, missedQuestions);
        }

        return mapper.toSubmissionResponse(finalSubmission);
    }

    @Override
    @Cacheable(value = "quiz_results", key = "#learnerId + '_' + #quizId")
    public List<QuizSubmissionResponse> getLearnerResults(String learnerId, String quizId) {
        return submissionRepository.findByLearnerIdAndQuizIdOrderBySubmittedAtDesc(learnerId, quizId)
                .stream()
                .map(mapper::toSubmissionResponse)
                .toList();
    }

    @Override
    public List<AIRecommendationResponse> getRemediation(String learnerId, String quizId) {
        return recommendationRepository.findByLearnerIdAndQuizIdOrderByCreatedAtDesc(learnerId, quizId)
                .stream()
                .map(mapper::toRecommendationResponse)
                .toList();
    }

    @Override
    public GlobalResultsResponse getGlobalResults() {
        List<Quiz> quizzes = quizRepository.findAll();
        List<QuizSubmission> submissions = submissionRepository.findAll();
        double averageScore = submissions.stream().mapToInt(QuizSubmission::getScoreObtained).average().orElse(0);
        double passRate = submissions.isEmpty() ? 0 : submissions.stream().filter(QuizSubmission::isPassed).count() * 100.0 / submissions.size();
        return GlobalResultsResponse.builder()
                .quizCount(quizzes.size())
                .submissionCount(submissions.size())
                .averageScore(averageScore)
                .passRate(passRate)
                .build();
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuizResponse validateQuiz(String quizId) {
        Quiz quiz = findQuiz(quizId);
        if (quiz.getQuestions().isEmpty()) {
            throw new BusinessException("A quiz must contain at least one question before validation");
        }
        validatePassingScore(quiz.getPassingScore(), mapper.totalPoints(quiz));
        quiz.setStatus(QuizStatus.PUBLISHED);
        return mapper.toQuizResponse(quizRepository.save(quiz), true);
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public void deleteInappropriateQuiz(String quizId) {
        quizRepository.delete(findQuiz(quizId));
    }

    // --- Admin methods (bypass teacher ownership) ---

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuizResponse createQuizByAdmin(QuizCreateRequest request) {
        Quiz quiz = Quiz.builder()
                .courseId(request.getCourseId())
                .chapterId(request.getChapterId())
                .title(request.getTitle())
                .description(request.getDescription())
                .timeLimitInMinutes(request.getTimeLimitInMinutes())
                .passingScore(request.getPassingScore())
                .status(QuizStatus.DRAFT)
                .createdBy("admin")
                .build();
        return mapper.toQuizResponse(quizRepository.save(quiz), true);
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuizResponse updateQuizByAdmin(String quizId, QuizUpdateRequest request) {
        Quiz quiz = findQuiz(quizId);
        quiz.setTitle(request.getTitle());
        quiz.setDescription(request.getDescription());
        return mapper.toQuizResponse(quizRepository.save(quiz), true);
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public void deleteQuizByAdmin(String quizId) {
        quizRepository.delete(findQuiz(quizId));
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuizResponse setChronoByAdmin(String quizId, ChronoRequest request) {
        Quiz quiz = findQuiz(quizId);
        quiz.setTimeLimitInMinutes(request.getTimeLimitInMinutes());
        return mapper.toQuizResponse(quizRepository.save(quiz), true);
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuizResponse setBaremeByAdmin(String quizId, BaremeRequest request) {
        Quiz quiz = findQuiz(quizId);
        validatePassingScore(request.getPassingScore(), mapper.totalPoints(quiz));
        quiz.setPassingScore(request.getPassingScore());
        return mapper.toQuizResponse(quizRepository.save(quiz), true);
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuestionResponse addQuestionByAdmin(String quizId, QuestionRequest request) {
        Quiz quiz = findQuiz(quizId);
        validateQuestionRequest(request);

        Question question = Question.builder()
                .quiz(quiz)
                .text(request.getText())
                .points(request.getPoints())
                .orderIndex(request.getOrderIndex())
                .build();

        Question savedQuestion = questionRepository.save(question);
        List<AnswerOption> options = request.getOptions().stream()
                .map(option -> AnswerOption.builder()
                        .question(savedQuestion)
                        .text(option.getText())
                        .correct(option.isCorrect())
                        .build())
                .toList();
        savedQuestion.setOptions(optionRepository.saveAll(options));
        quiz.getQuestions().add(savedQuestion);
        if (quiz.getStatus() == QuizStatus.PUBLISHED) {
            validatePassingScore(quiz.getPassingScore(), mapper.totalPoints(quiz));
        }
        return mapper.toQuestionResponse(savedQuestion, true);
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public void removeQuestionByAdmin(String quizId, String questionId) {
        Quiz quiz = findQuiz(quizId);
        Question question = findQuestion(questionId);
        if (!question.getQuiz().getId().equals(quizId)) {
            throw new ResourceNotFoundException("Question not found in this quiz");
        }
        quiz.getQuestions().remove(question);
        questionRepository.delete(question);
        if (quiz.getStatus() == QuizStatus.PUBLISHED) {
            validatePassingScore(quiz.getPassingScore(), mapper.totalPoints(quiz));
        }
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public List<QuestionResponse> generateQuestionsByAdmin(String quizId, AiGenerateRequest request) {
        Quiz quiz = findQuiz(quizId);
        List<QuestionAiTemplate> aiQuestions = fetchAiQuestions(request);
        int startIndex = quiz.getQuestions().size();
        List<QuestionResponse> generated = new ArrayList<>();
        for (int i = 0; i < aiQuestions.size(); i++) {
            QuestionAiTemplate q = aiQuestions.get(i);
            QuestionRequest questionRequest = QuestionRequest.builder()
                    .text(q.text())
                    .points(q.points())
                    .orderIndex(startIndex + i)
                    .options(q.options().stream()
                            .map(o -> OptionRequest.builder().text(o.text()).correct(o.isCorrect()).build())
                            .toList())
                    .build();
            generated.add(addQuestionByAdmin(quizId, questionRequest));
        }
        return generated;
    }

    @Override
    public CourseAnalyticsResponse analyzeCourseDifficultiesByAdmin(String courseId) {
        List<Quiz> quizzes = quizRepository.findByCourseId(courseId);
        Set<String> quizIds = quizzes.stream().map(Quiz::getId).collect(Collectors.toSet());
        List<QuizSubmission> submissions = submissionRepository.findByQuizCourseId(courseId).stream()
                .filter(submission -> quizIds.contains(submission.getQuiz().getId()))
                .toList();
        List<SubmissionAnswer> answers = submissionAnswerRepository.findBySubmissionQuizCourseId(courseId).stream()
                .filter(answer -> quizIds.contains(answer.getSubmission().getQuiz().getId()))
                .toList();

        return buildCourseAnalytics(courseId, quizzes.size(), submissions, answers);
    }

    private void updateLearnerScore(String learnerId, Quiz quiz, QuizSubmission submission) {
        LearnerScore score = learnerScoreRepository.findByLearnerIdAndQuizId(learnerId, quiz.getId())
                .orElse(LearnerScore.builder()
                        .learnerId(learnerId)
                        .quiz(quiz)
                        .bestScore(0)
                        .attempts(0)
                        .passed(false)
                        .build());
        score.setAttempts(score.getAttempts() + 1);
        score.setBestScore(Math.max(score.getBestScore(), submission.getScoreObtained()));
        score.setPassed(score.isPassed() || submission.isPassed());
        score.setLastSubmittedAt(LocalDateTime.now());
        learnerScoreRepository.save(score);
    }

    private void generateRemediation(String learnerId, Quiz quiz, List<Question> missedQuestions) {
        String difficulties = missedQuestions.isEmpty()
                ? "Score below passing threshold despite no directly missed question."
                : missedQuestions.stream().map(Question::getText).collect(Collectors.joining(" | "));
        List<String> recommendations = missedQuestions.stream()
                .map(question -> "Reviser la notion liee a: " + question.getText())
                .distinct()
                .toList();

        recommendationRepository.save(AIRecommendation.builder()
                .learnerId(learnerId)
                .quizId(quiz.getId())
                .detectedDifficulties(difficulties)
                .recommendedLessons(recommendations.isEmpty() ? List.of("Revoir le chapitre associe au quiz") : recommendations)
                .build());
    }

    private CourseAnalyticsResponse buildCourseAnalytics(
            String courseId,
            long quizCount,
            List<QuizSubmission> submissions,
            List<SubmissionAnswer> answers
    ) {
        double averageScore = submissions.stream().mapToInt(QuizSubmission::getScoreObtained).average().orElse(0);
        double passRate = submissions.isEmpty() ? 0 : submissions.stream().filter(QuizSubmission::isPassed).count() * 100.0 / submissions.size();

        Map<String, List<SubmissionAnswer>> byQuestion = answers.stream()
                .collect(Collectors.groupingBy(answer -> answer.getQuestion().getId()));
        List<QuestionDifficultyResponse> difficultQuestions = byQuestion.values().stream()
                .map(questionAnswers -> {
                    SubmissionAnswer first = questionAnswers.getFirst();
                    long total = questionAnswers.size();
                    long failed = questionAnswers.stream().filter(answer -> !answer.isCorrect()).count();
                    return QuestionDifficultyResponse.builder()
                            .questionId(first.getQuestion().getId())
                            .questionText(first.getQuestion().getText())
                            .totalAttempts(total)
                            .failedAttempts(failed)
                            .failureRate(total == 0 ? 0 : failed * 100.0 / total)
                            .build();
                })
                .sorted(Comparator.comparingDouble(QuestionDifficultyResponse::getFailureRate).reversed())
                .toList();

        return CourseAnalyticsResponse.builder()
                .courseId(courseId)
                .quizCount(quizCount)
                .submissionCount(submissions.size())
                .averageScore(averageScore)
                .passRate(passRate)
                .difficultQuestions(difficultQuestions)
                .build();
    }

    private void validateQuestionRequest(QuestionRequest request) {
        long correctOptions = request.getOptions().stream().filter(OptionRequest::isCorrect).count();
        if (correctOptions != 1) {
            throw new BusinessException("A question must have exactly one correct option");
        }
    }

    private void validatePassingScore(Integer passingScore, Integer totalPoints) {
        if (passingScore < 0) {
            throw new BusinessException("Passing score must be greater than or equal to 0");
        }
        if (totalPoints > 0 && passingScore > totalPoints) {
            throw new BusinessException("Passing score cannot exceed total quiz points: " + totalPoints);
        }
    }

    private Quiz findOwnedQuiz(String teacherId, String quizId) {
        Quiz quiz = findQuiz(quizId);
        if (!quiz.getCreatedBy().equals(teacherId)) {
            throw new ForbiddenException("You can only manage quizzes you created");
        }
        return quiz;
    }

    private Quiz findQuiz(String quizId) {
        return quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with id: " + quizId));
    }

    private Question findQuestion(String questionId) {
        return questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + questionId));
    }

    private List<QuestionAiTemplate> fetchAiQuestions(AiGenerateRequest request) {
        String url = aiUrl + "/api/internal/ai/generate-quiz";
        String difficulty = request.getDifficulty() != null && !request.getDifficulty().isBlank()
                ? request.getDifficulty() : "MOYEN";
        Map<String, Object> body = new HashMap<>();
        body.put("courseContent", request.getCourseContext());
        body.put("questionCount", request.getQuestionCount());
        body.put("difficulty", difficulty);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("X-User-Id", "quiz-service");
        headers.set("X-User-Role", "SERVICE");

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

        try {
            ResponseEntity<AiQuizResponse> response = restTemplate.exchange(
                    url, HttpMethod.POST, entity, AiQuizResponse.class);

            AiQuizResponse aiResponse = response.getBody();
            if (aiResponse == null || !aiResponse.success() || aiResponse.data() == null
                    || aiResponse.data().questions() == null || aiResponse.data().questions().isEmpty()) {
                throw new BusinessException("L'IA n'a pas pu generer les questions. Veuillez reessayer.");
            }
            return aiResponse.data().questions();
        } catch (org.springframework.web.client.ResourceAccessException e) {
            throw new BusinessException("Le service IA est inaccessible (port 8086). Verifiez qu'il est demarre.");
        } catch (org.springframework.web.client.HttpClientErrorException | org.springframework.web.client.HttpServerErrorException e) {
            throw new BusinessException("Le service IA a retourne une erreur: " + e.getStatusCode());
        }
    }

    private String summarizeContext(String context) {
        if (context == null) return "";
        return context.length() <= 80 ? context : context.substring(0, 80) + "...";
    }
    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuestionResponse updateQuestion(String teacherId, String quizId, String questionId, QuestionRequest request) {
        Quiz quiz = findOwnedQuiz(teacherId, quizId);
        return updateQuestionInternal(quiz, questionId, request);
    }

    @Override
    @CacheEvict(value = "quizzes", allEntries = true)
    @Transactional
    public QuestionResponse updateQuestionByAdmin(String quizId, String questionId, QuestionRequest request) {
        Quiz quiz = findQuiz(quizId);
        return updateQuestionInternal(quiz, questionId, request);
    }

    private QuestionResponse updateQuestionInternal(Quiz quiz, String questionId, QuestionRequest request) {
        Question question = findQuestion(questionId);
        if (!question.getQuiz().getId().equals(quiz.getId())) {
            throw new ResourceNotFoundException("Question not found in this quiz");
        }
        validateQuestionRequest(request);

        question.setText(request.getText());
        question.setPoints(request.getPoints());
        question.setOrderIndex(request.getOrderIndex());

        optionRepository.deleteAll(question.getOptions());
        List<AnswerOption> options = request.getOptions().stream()
                .map(option -> AnswerOption.builder()
                        .question(question)
                        .text(option.getText())
                        .correct(option.isCorrect())
                        .build())
                .toList();
        question.setOptions(optionRepository.saveAll(options));
        Question saved = questionRepository.save(question);

        if (quiz.getStatus() == QuizStatus.PUBLISHED) {
            validatePassingScore(quiz.getPassingScore(), mapper.totalPoints(quiz));
        }
        return mapper.toQuestionResponse(saved, true);
    }
}


