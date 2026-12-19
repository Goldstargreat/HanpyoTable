package com.example.haksa.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** 승인 요청 보내기 */
public record ApprovalCreateRequest(
        @NotNull(message = "학생을 선택하세요.") Long studentId,
        @NotNull(message = "과목을 선택하세요.") Long courseId,
        @NotBlank(message = "요청 사유를 입력하세요.")
        @Size(max = 200, message = "요청 사유는 200자 이하로 입력하세요.")
        String reason
) {
}
