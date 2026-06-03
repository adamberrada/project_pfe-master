package com.anouar.elearning.notification.controller;

import com.anouar.elearning.notification.dto.AdminBroadcastRequest;
import com.anouar.elearning.notification.dto.AdminBroadcastResponse;
import com.anouar.elearning.notification.dto.ApiResponse;
import com.anouar.elearning.notification.entity.NotificationAudience;
import com.anouar.elearning.notification.service.AdminBroadcastService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/notifications")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminNotificationController {

    private final AdminBroadcastService adminBroadcastService;

    @GetMapping
    public ApiResponse<List<AdminBroadcastResponse>> listSent() {
        return ApiResponse.<List<AdminBroadcastResponse>>builder()
                .success(true)
                .message("Admin notifications fetched successfully")
                .data(adminBroadcastService.listAll())
                .build();
    }

    @GetMapping("/recipients-count")
    public ApiResponse<Integer> recipientsCount(@RequestParam NotificationAudience audience) {
        return ApiResponse.<Integer>builder()
                .success(true)
                .message("Recipients counted")
                .data(adminBroadcastService.countRecipients(audience))
                .build();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AdminBroadcastResponse> send(@Valid @RequestBody AdminBroadcastRequest request) {
        return ApiResponse.<AdminBroadcastResponse>builder()
                .success(true)
                .message("Notification sent successfully")
                .data(adminBroadcastService.create(request))
                .build();
    }

    @PutMapping("/{id}")
    public ApiResponse<AdminBroadcastResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody AdminBroadcastRequest request
    ) {
        return ApiResponse.<AdminBroadcastResponse>builder()
                .success(true)
                .message("Notification updated successfully")
                .data(adminBroadcastService.update(id, request))
                .build();
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable Long id) {
        adminBroadcastService.delete(id);
    }
}
