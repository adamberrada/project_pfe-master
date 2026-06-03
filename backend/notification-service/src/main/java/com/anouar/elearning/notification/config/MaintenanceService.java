package com.anouar.elearning.notification.config;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Service
public class MaintenanceService {
    private static final long CACHE_TTL_MS = 30_000;
    private final RestTemplate restTemplate;
    private Boolean cachedMaintenanceMode;
    private long lastFetchTime;

    public MaintenanceService() {
        this.restTemplate = new RestTemplate();
        this.cachedMaintenanceMode = null;
        this.lastFetchTime = 0;
    }

    public boolean isMaintenanceMode() {
        long now = System.currentTimeMillis();
        if (cachedMaintenanceMode != null && (now - lastFetchTime) < CACHE_TTL_MS) {
            return cachedMaintenanceMode;
        }
        try {
            var response = restTemplate.getForObject(
                    "http://localhost:8087/api/public/platform/maintenance",
                    Map.class
            );
            if (response != null && response.containsKey("data")) {
                var data = (Map<String, Object>) response.get("data");
                cachedMaintenanceMode = Boolean.TRUE.equals(data.get("maintenanceMode"));
            } else {
                cachedMaintenanceMode = false;
            }
        } catch (Exception e) {
            cachedMaintenanceMode = false;
        }
        lastFetchTime = now;
        return cachedMaintenanceMode;
    }
}
