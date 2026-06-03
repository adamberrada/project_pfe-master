package com.anouar.elearning.auth.dto;

import java.util.List;
import java.util.Map;

public record UserStatsResponse(
        long totalUsers,
        long newUsersThisMonth,
        List<RoleCount> usersByRole,
        List<MonthlyGrowth> userGrowth) {

    public record RoleCount(String role, long count) {}

    public record MonthlyGrowth(String month, long users) {}
}
