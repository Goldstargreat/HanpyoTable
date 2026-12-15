package com.example.haksa.sms;

/** 문자 발송. 실제 업체 연동 시 이 인터페이스를 구현한 빈을 추가한다. */
public interface SmsSender {

    void send(String phoneDigits, String message);

    /**
     * 개발용 발송기만 true: 인증번호를 API 응답에 실어 화면에 보여준다.
     * 실제 발송기(NHN Cloud 등)는 절대 true 로 두지 말 것.
     */
    default boolean exposesCodeForDev() {
        return false;
    }
}
