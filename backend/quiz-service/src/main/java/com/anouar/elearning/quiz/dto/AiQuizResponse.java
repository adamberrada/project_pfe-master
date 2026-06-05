package com.anouar.elearning.quiz.dto;

import java.util.List;

public record AiQuizResponse(
        boolean success,
        String message,
        QuizAiTemplateData data) {

    public record QuizAiTemplateData(List<QuestionAiTemplate> questions) {}
}
