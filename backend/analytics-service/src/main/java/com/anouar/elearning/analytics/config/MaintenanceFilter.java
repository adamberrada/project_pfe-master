package com.anouar.elearning.analytics.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

public class MaintenanceFilter extends OncePerRequestFilter {

    private final MaintenanceService maintenanceService;

    public MaintenanceFilter(MaintenanceService maintenanceService) {
        this.maintenanceService = maintenanceService;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return path.startsWith("/h2-console")
                || path.startsWith("/api/internal/")
                || path.equals("/error");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String role = request.getHeader("X-User-Role");
        boolean isAdmin = "ADMIN".equals(role) || "ADMINISTRATEUR".equals(role);

        if (!isAdmin && maintenanceService.isMaintenanceMode()) {
            response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"success\":false,\"message\":\"La plateforme est en maintenance. Veuillez réessayer plus tard.\",\"data\":null}");
            return;
        }

        filterChain.doFilter(request, response);
    }
}
