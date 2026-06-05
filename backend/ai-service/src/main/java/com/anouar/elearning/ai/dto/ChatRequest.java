package com.anouar.elearning.ai.dto;

import java.util.List;
import java.util.Map;

public record ChatRequest(
    String message,
    String courseId,
    String lessonId,
    List<Map<String, String>> history
) {
    public record ChatMessage(String role, String content) {}
}
