package com.anouar.elearning.quiz.dto;

import java.util.List;

public record QuestionAiTemplate(
        String text,
        int points,
        List<OptionAiTemplate> options) {
}
