package com.anouar.elearning.course.dto;

import java.util.List;

public record CourseStatsResponse(
        long totalCourses,
        long pendingApprovals,
        List<CategoryCount> coursesByCategory) {

    public record CategoryCount(String category, long count) {}
}
