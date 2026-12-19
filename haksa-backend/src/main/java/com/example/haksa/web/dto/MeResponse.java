package com.example.haksa.web.dto;

import com.example.haksa.security.LoginUser;

public record MeResponse(String username, String role, String name, Long studentId) {

    public static MeResponse from(LoginUser user) {
        return new MeResponse(user.getUsername(), user.getRole().name(), user.getDisplayName(), user.getStudentId());
    }
}
