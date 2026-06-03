package com.anouar.elearning.platform.config;

import com.anouar.elearning.platform.service.PlatformConfigurationService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

public class MaintenanceFilter extends OncePerRequestFilter {

    private final PlatformConfigurationService configurationService;

    public MaintenanceFilter(PlatformConfigurationService configurationService) {
        this.configurationService = configurationService;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return path.startsWith("/api/public/")
                || path.startsWith("/h2-console")
                || path.equals("/error");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String role = request.getHeader("X-User-Role");
        boolean isAdmin = "ADMIN".equals(role) || "ADMINISTRATEUR".equals(role);

        if (!isAdmin) {
            try {
                boolean maintenance = configurationService.getCurrentConfiguration().maintenanceMode();
                if (maintenance) {
                    response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
                    response.setContentType("application/json;charset=UTF-8");
                    response.getWriter().write("{\"success\":false,\"message\":\"La plateforme est en maintenance. Veuillez réessayer plus tard.\",\"data\":null}");
                    return;
                }
            } catch (Exception e) {
                // service not ready yet — allow through
            }
        }

        filterChain.doFilter(request, response);
    }
}
