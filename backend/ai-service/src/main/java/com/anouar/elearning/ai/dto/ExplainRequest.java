package com.anouar.elearning.ai.dto;

import java.util.List;

public record ExplainRequest(
    String question,
    String correctAnswer,
    String userAnswer,
    List<String> options
) {}
