package com.example.haksa.web.dto;

import jakarta.validation.constraints.NotBlank;

public record SmsVerifyRequest(
        @NotBlank(message = "인증번호를 다시 요청하세요.") String requestId,
        @NotBlank(message = "인증번호를 입력하세요.") String code
) {
}
