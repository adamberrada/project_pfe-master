package com.anouar.elearning.course.controller;

import com.anouar.elearning.course.dto.ApiResponse;
import com.anouar.elearning.course.dto.PomodoroRequest;
import com.anouar.elearning.course.dto.PomodoroResponse;
import com.anouar.elearning.course.security.SecurityUtils;
import com.anouar.elearning.course.service.PomodoroService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/learner/pomodoro")
@RequiredArgsConstructor
@PreAuthorize("hasRole('LEARNER')")
public class PomodoroController {

    private final PomodoroService pomodoroService;

    @PostMapping("/start")
    public ResponseEntity<ApiResponse<PomodoroResponse>> start(@Valid @RequestBody PomodoroRequest req) {
        return ResponseEntity.ok(ApiResponse.success(
                "Session started!",
                pomodoroService.startSession(SecurityUtils.currentUser().id(), req)
        ));
    }

    @PostMapping("/{sessionId}/complete")
    public ResponseEntity<ApiResponse<PomodoroResponse>> complete(@PathVariable String sessionId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Session completed!",
                pomodoroService.completeSession(sessionId, SecurityUtils.currentUser().id())
        ));
    }

    @GetMapping("/history")
    public ResponseEntity<ApiResponse<List<PomodoroResponse>>> history() {
        return ResponseEntity.ok(ApiResponse.success(
                "History retrieved!",
                pomodoroService.getHistory(SecurityUtils.currentUser().id())
        ));
    }

    @GetMapping("/course/{courseId}")
    public ResponseEntity<ApiResponse<List<PomodoroResponse>>> courseSessions(@PathVariable String courseId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Course sessions retrieved!",
                pomodoroService.getCourseSessions(SecurityUtils.currentUser().id(), courseId)
        ));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> stats() {
        String learnerId = SecurityUtils.currentUser().id();
        return ResponseEntity.ok(ApiResponse.success(
                "Stats retrieved!",
                Map.of(
                        "completedSessions", pomodoroService.getCompletedCount(learnerId),
                        "todayMinutes", pomodoroService.getTodayMinutes(learnerId)
                )
        ));
    }
}
