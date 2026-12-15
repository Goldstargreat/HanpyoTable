package com.example.haksa.security;

import com.example.haksa.exception.BusinessException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class CurrentUser {

    private CurrentUser() {
    }

    public static LoginUser get() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof LoginUser u) {
            return u;
        }
        throw new BusinessException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
    }

    /** 학생은 본인 데이터만 다룰 수 있다 */
    public static void checkOwnStudent(Long studentId) {
        LoginUser u = get();
        if (!u.isAdmin() && !studentId.equals(u.getStudentId())) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "본인의 정보만 처리할 수 있습니다.");
        }
    }
}
