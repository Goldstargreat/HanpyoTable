package com.example.haksa.web.dto;

import com.example.haksa.domain.ApprovalRequest;

import java.time.LocalDateTime;

public record ApprovalResponse(
        Long id,
        Long studentId, String studentNo, String studentName,
        Long courseId, String courseCode, String courseName,
        boolean overCapacity, boolean overCredits,
        String reason, String status, String adminComment,
        LocalDateTime createdAt, LocalDateTime decidedAt
) {

    public static ApprovalResponse from(ApprovalRequest request) {
        return new ApprovalResponse(
                request.getId(),
                request.getStudent().getId(), request.getStudent().getStudentNo(), request.getStudent().getName(),
                request.getCourse().getId(), request.getCourse().getCode(), request.getCourse().getName(),
                request.isOverCapacity(), request.isOverCredits(),
                request.getReason(), request.getStatus().name(), request.getAdminComment(),
                request.getCreatedAt(), request.getDecidedAt());
    }
}
