package com.example.haksa.security;

import java.time.DateTimeException;
import java.time.LocalDate;

/**
 * 생년월일(6자리) + 주민등록번호 뒷자리 첫 글자(성별), 휴대폰번호 정규화·검사.
 * 주민등록번호 전체는 법적 근거가 없어 받지 않는다.
 */
public final class PersonalInfo {

    private PersonalInfo() {
    }

    /** 숫자만 남긴다 (하이픈·공백 제거) */
    public static String digits(String text) {
        return text == null ? "" : text.replaceAll("\\D", "");
    }

    /**
     * 생년월일 6자리(YYMMDD) + 성별코드(1~8) → 실제 생년월일. 잘못되면 null.
     * 1,2,5,6 = 1900년대 / 3,4,7,8 = 2000년대 (5~8은 외국인)
     */
    public static LocalDate toBirthDate(String yymmdd, String genderCode) {
        if (yymmdd == null || genderCode == null || !yymmdd.matches("\\d{6}") || !genderCode.matches("[1-8]")) {
            return null;
        }
        boolean is1900s = "1256".contains(genderCode);
        int year = (is1900s ? 1900 : 2000) + Integer.parseInt(yymmdd.substring(0, 2));
        int month = Integer.parseInt(yymmdd.substring(2, 4));
        int day = Integer.parseInt(yymmdd.substring(4, 6));
        try {
            LocalDate birthDate = LocalDate.of(year, month, day);
            if (birthDate.isAfter(LocalDate.now())) {
                return null; // 미래의 날짜는 생년월일이 될 수 없다.
            }
            return birthDate;
        } catch (DateTimeException e) {
            return null; // 2월 30일처럼 없는 날짜
        }
    }

    /** 휴대폰번호: 010/011/016/017/018/019 + 7~8자리 */
    public static boolean isValidPhone(String phoneDigits) {
        return phoneDigits.matches("01[016789]\\d{7,8}");
    }

    /** 로그용 마스킹: 01012345678 → 010****5678 */
    public static String maskPhone(String phoneDigits) {
        if (phoneDigits.length() < 8) {
            return "***";
        }
        return phoneDigits.substring(0, 3) + "****" + phoneDigits.substring(phoneDigits.length() - 4);
    }
}
