package com.example.haksa.exception;

import org.springframework.http.HttpStatus;

/** 업무 규칙 위반 (중복, 정원 초과 등). 메시지는 화면에 그대로 표시된다. */
public class BusinessException extends RuntimeException {

    private final HttpStatus status;

    public BusinessException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    /** 404. 예) notFound("학생") → "학생을(를) 찾을 수 없습니다." */
    public static BusinessException notFound(String target) {
        return new BusinessException(HttpStatus.NOT_FOUND, target + "을(를) 찾을 수 없습니다.");
    }

    /** 409: 중복, 정원 마감처럼 지금 상태와 부딪힐 때 */
    public static BusinessException conflict(String message) {
        return new BusinessException(HttpStatus.CONFLICT, message);
    }

    /** 400: 입력값이 규칙에 맞지 않을 때 */
    public static BusinessException badRequest(String message) {
        return new BusinessException(HttpStatus.BAD_REQUEST, message);
    }

    public HttpStatus getStatus() {
        return status;
    }
}
