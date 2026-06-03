package com.anouar.elearning.notification.config;

import com.anouar.elearning.notification.exception.UnauthorizedException;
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
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final MaintenanceService maintenanceService;

    public SecurityConfig(MaintenanceService maintenanceService) {
        this.maintenanceService = maintenanceService;
    }

    @Bean
    UserDetailsService userDetailsService() {
        return username -> {
            throw new UsernameNotFoundException("Password authentication is disabled for notification-service.");
        };
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(List.of(
                "http://localhost:3000", "http://127.0.0.1:3000",
                "http://localhost:5173", "http://127.0.0.1:5173",
                "http://169.254.9.184:3000",
                "https://YOUR_DOMAIN",
                "https://*.ngrok-free.app"
        ));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http.csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth.requestMatchers("/h2-console/**").permitAll()
                        .requestMatchers("/api/internal/**").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .anyRequest().authenticated())
                .headers(headers -> headers.frameOptions(frame -> frame.disable()))
                .addFilterBefore(new MaintenanceFilter(maintenanceService), UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(new HeaderAuthenticationFilter(), UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    static class HeaderAuthenticationFilter extends OncePerRequestFilter {

        @Override
        protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
                throws ServletException, IOException {
            if (request.getRequestURI().startsWith("/h2-console") || request.getRequestURI().startsWith("/api/internal")
                    || "OPTIONS".equalsIgnoreCase(request.getMethod())) {
                filterChain.doFilter(request, response);
                return;
            }

            String userId = request.getHeader("X-User-Id");
            String role = request.getHeader("X-User-Role");

            if (userId == null || userId.isBlank() || role == null || role.isBlank()) {
                String authHeader = request.getHeader("Authorization");
                if (authHeader != null && authHeader.startsWith("Bearer ")) {
                    String token = authHeader.substring(7);
                    Map<String, String> claims = parseJwtPayload(token);
                    if (claims != null) {
                        userId = claims.get("userId");
                        role = claims.get("role");
                    }
                }
            }

            if (userId == null || userId.isBlank() || role == null || role.isBlank()) {
                throw new UnauthorizedException("Missing authentication: X-User-Id and X-User-Role headers or Bearer token required");
            }

            var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()));
            var authentication = new UsernamePasswordAuthenticationToken(userId, null, authorities);
            SecurityContextHolder.getContext().setAuthentication(authentication);
            filterChain.doFilter(request, response);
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
                    boolean inKey = true;
                    boolean inString = false;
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
                            key = new StringBuilder();
                            val = new StringBuilder();
                            inKey = true;
                            continue;
                        }
                    }
                    if (key.length() > 0) {
                        result.put(key.toString().trim(), val.toString().trim());
                    }
                }
                return result;
            } catch (Exception e) {
                return null;
            }
        }
    }
}
