package com.example.haksa.web.dto;

/** 비밀번호 규칙: 8~50자, 영문과 숫자를 각각 1자 이상 */
public final class PasswordRule {

    public static final String REGEX = "^(?=.*[A-Za-z])(?=.*\\d).{8,50}$";
    public static final String MESSAGE = "비밀번호는 영문과 숫자를 포함해 8자 이상으로 입력하세요.";

    private PasswordRule() {
    }
}
