package com.example.haksa.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ResetPasswordRequest(
        @NotBlank(message = "아이디를 입력하세요.") String username,
        @NotBlank(message = "이름을 입력하세요.") String name,
        @NotBlank(message = "생년월일 6자리를 입력하세요.") String birth,
        @NotBlank(message = "주민등록번호 뒷자리 첫 글자를 입력하세요.") String genderCode,
        @NotBlank(message = "휴대폰번호를 입력하세요.") String phone,
        @NotBlank(message = "휴대폰 인증을 완료하세요.") String verificationToken,
        @NotBlank(message = "새 비밀번호를 입력하세요.")
        @Pattern(regexp = PasswordRule.REGEX, message = PasswordRule.MESSAGE) String newPassword
) {
}
