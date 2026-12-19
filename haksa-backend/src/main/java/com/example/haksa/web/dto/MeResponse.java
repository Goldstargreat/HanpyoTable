package com.example.haksa.web.dto;

import com.example.haksa.security.LoginUser;

/** 로그인 사용자 정보. studentNo 는 학생 계정일 때만 있다. (관리자는 null) */
public record MeResponse(String username, String role, String name, Long studentId, String studentNo) {

    public static MeResponse from(LoginUser user, String studentNo) {
        return new MeResponse(user.getUsername(), user.getRole().name(), user.getDisplayName(),
                user.getStudentId(), studentNo);
    }
}
