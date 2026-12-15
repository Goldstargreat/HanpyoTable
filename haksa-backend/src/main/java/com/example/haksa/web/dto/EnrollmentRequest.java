package com.example.haksa.web.dto;

import jakarta.validation.constraints.NotNull;

public record EnrollmentRequest(
        @NotNull(message = "학생을 선택하세요.") Long studentId,
        @NotNull(message = "과목을 선택하세요.") Long courseId
) {
}
