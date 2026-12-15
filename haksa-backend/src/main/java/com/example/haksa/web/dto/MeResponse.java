package com.example.haksa.web.dto;

import com.example.haksa.security.LoginUser;

public record MeResponse(String username, String role, String name, Long studentId) {

    public static MeResponse from(LoginUser u) {
        return new MeResponse(u.getUsername(), u.getRole().name(), u.getDisplayName(), u.getStudentId());
    }
}
