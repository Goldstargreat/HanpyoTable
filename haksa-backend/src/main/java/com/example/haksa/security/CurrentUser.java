package com.example.haksa.security;

import com.example.haksa.exception.BusinessException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/** 지금 로그인한 사용자를 꺼내는 도우미 */
public final class CurrentUser {

    private CurrentUser() {
    }

    /** 로그인한 사용자. 로그인하지 않았으면 401 */
    public static LoginUser get() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof LoginUser user) {
            return user;
        }
        throw new BusinessException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
    }

    /** 학생은 본인 데이터만 다룰 수 있다 */
    public static void checkOwnStudent(Long studentId) {
        LoginUser user = get();
        if (!user.isAdmin() && !studentId.equals(user.getStudentId())) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "본인의 정보만 처리할 수 있습니다.");
        }
    }
}
