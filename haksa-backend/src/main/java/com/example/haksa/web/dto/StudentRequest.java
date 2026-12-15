package com.example.haksa.web.dto;

import jakarta.validation.constraints.*;

public record StudentRequest(
        @NotBlank(message = "학번을 입력하세요.")
        @Pattern(regexp = "\\d{10}", message = "학번은 숫자 10자리로 입력하세요.")
        String studentNo,

        @NotBlank(message = "이름을 입력하세요.")
        @Size(max = 50, message = "이름은 50자 이하로 입력하세요.")
        String name,

        @NotBlank(message = "학과를 선택하세요.")
        String dept,

        @Min(value = 1, message = "학년은 1~4 사이여야 합니다.")
        @Max(value = 4, message = "학년은 1~4 사이여야 합니다.")
        int year,

        @NotBlank(message = "학적 상태를 선택하세요.")
        @Pattern(regexp = "재학|휴학|졸업|제적|중퇴", message = "학적 상태는 재학/휴학/졸업/제적/중퇴 중 하나여야 합니다.")
        String status,

        @NotBlank(message = "이메일을 입력하세요.")
        @Email(message = "이메일 형식이 올바르지 않습니다.")
        @Size(max = 100, message = "이메일은 100자 이하로 입력하세요.")
        String email
) {
}
