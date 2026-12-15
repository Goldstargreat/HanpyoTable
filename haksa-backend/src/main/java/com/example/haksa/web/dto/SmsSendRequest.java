package com.example.haksa.web.dto;

import com.example.haksa.domain.PhoneVerification;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record SmsSendRequest(
        @NotBlank(message = "휴대폰번호를 입력하세요.") String phone,
        @NotNull(message = "인증 용도가 없습니다.") PhoneVerification.Purpose purpose
) {
}
