package com.example.haksa.web.dto;

import jakarta.validation.constraints.*;

public record SignupRequest(
        @NotBlank(message = "아이디를 입력하세요.")
        @Pattern(regexp = "^[a-z][a-z0-9_]{3,19}$", message = "아이디는 영문 소문자로 시작하는 4~20자(소문자·숫자·_)로 입력하세요.")
        String username,

        @NotBlank(message = "비밀번호를 입력하세요.")
        @Pattern(regexp = PasswordRule.REGEX, message = PasswordRule.MESSAGE)
        String password,

        @NotBlank(message = "이름을 입력하세요.")
        String name,

        @NotBlank(message = "학번을 입력하세요.")
        @Pattern(regexp = "\\d{10}", message = "학번은 숫자 10자리로 입력하세요.")
        String studentNo,

        @NotBlank(message = "생년월일 6자리를 입력하세요.")
        @Pattern(regexp = "\\d{6}", message = "생년월일은 6자리 숫자로 입력하세요. (예: 050315)")
        String birth,

        @NotBlank(message = "주민등록번호 뒷자리 첫 글자를 입력하세요.")
        @Pattern(regexp = "[1-8]", message = "주민등록번호 뒷자리 첫 글자는 1~8 중 하나입니다.")
        String genderCode,

        @NotBlank(message = "휴대폰번호를 입력하세요.")
        String phone,

        @NotBlank(message = "휴대폰 인증을 완료하세요.")
        String verificationToken,

        @AssertTrue(message = "개인정보 수집·이용에 동의해야 가입할 수 있습니다.")
        boolean agreePrivacy
) {
}
