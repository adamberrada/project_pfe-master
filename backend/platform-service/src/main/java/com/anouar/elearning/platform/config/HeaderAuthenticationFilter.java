package com.anouar.elearning.platform.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class HeaderAuthenticationFilter extends OncePerRequestFilter {

    private final String internalSecret;

    public HeaderAuthenticationFilter(String internalSecret) {
        this.internalSecret = internalSecret;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        if (path.startsWith("/api/public") || path.equals("/error") || "OPTIONS".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        String userId = request.getHeader("X-User-Id");
        String role = request.getHeader("X-User-Role");
        String secret = request.getHeader("X-Internal-Secret");

        boolean trustHeaders = secret != null && secret.equals(internalSecret);

        if (!trustHeaders && (userId == null || userId.isBlank() || role == null || role.isBlank())) {
            String authHeader = request.getHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                Map<String, String> claims = parseJwtPayload(authHeader.substring(7));
                if (claims != null) {
                    userId = claims.get("userId");
                    role = claims.get("role");
                }
            }
        }

        if (hasText(userId) && hasText(role) && isAdminRole(role)) {
            UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                    userId, null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
            );
            SecurityContextHolder.getContext().setAuthentication(authentication);
        }

        filterChain.doFilter(request, response);
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private boolean isAdminRole(String role) {
        return "ADMIN".equals(role) || "ADMINISTRATEUR".equals(role);
    }

    private Map<String, String> parseJwtPayload(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length < 2) return null;
            String json = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
            Map<String, String> result = new HashMap<>();
            json = json.trim();
            if (json.startsWith("{") && json.endsWith("}")) {
                json = json.substring(1, json.length() - 1);
                boolean inKey = true, inString = false;
                StringBuilder key = new StringBuilder();
                StringBuilder val = new StringBuilder();
                boolean escaped = false;
                for (int i = 0; i < json.length(); i++) {
                    char c = json.charAt(i);
                    if (escaped) { if (inString) val.append(c); else key.append(c); escaped = false; continue; }
                    if (c == '\\' && inString) { escaped = true; continue; }
                    if (inString) {
                        if (c == '"') { inString = false; continue; }
                        if (inKey) key.append(c); else val.append(c);
                        continue;
                    }
                    if (c == '"') { inString = true; continue; }
                    if (c == ':') { inKey = false; continue; }
                    if (c == ',' && !inKey) {
                        result.put(key.toString().trim(), val.toString().trim());
                        key = new StringBuilder(); val = new StringBuilder();
                        inKey = true;
                    }
                }
                if (key.length() > 0) result.put(key.toString().trim(), val.toString().trim());
            }
            return result;
        } catch (Exception e) {
            return null;
        }
    }
}
