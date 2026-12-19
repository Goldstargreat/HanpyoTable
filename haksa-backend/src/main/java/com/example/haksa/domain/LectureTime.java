package com.example.haksa.domain;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 강의시간 문자열 "월수 09:00-10:50" 형식 해석.
 * 요일(월~토 1개 이상) + 공백 + 시작-종료(HH:mm)
 *
 * 수업은 교시 단위: 1교시 09:00 시작, 한 교시 = 수업 50분 + 쉬는 시간 10분.
 * 그래서 시작은 정시(HH:00), 끝은 HH:50 이어야 한다. (예: 2교시 연강 09:00-10:50)
 */
public record LectureTime(String days, int startMinutes, int endMinutes) {

    public static final int FIRST_PERIOD_START = 9 * 60;   // 1교시 09:00
    public static final int LAST_PERIOD = 13;              // 13교시 21:00-21:50
    public static final int CLASS_MINUTES = 50;
    public static final int BREAK_MINUTES = 10;

    /** 입력 검증용: 정시 시작, HH:50 종료 (교시 범위는 isPeriodAligned 로 다시 확인) */
    public static final String REGEX = "^[월화수목금토]+ ([01]\\d|2[0-3]):00-([01]\\d|2[0-3]):50$";

    private static final Pattern PATTERN = Pattern.compile("^([월화수목금토]+) (\\d{2}):(\\d{2})-(\\d{2}):(\\d{2})$");

    /** 형식이 맞지 않으면 null */
    public static LectureTime parse(String text) {
        if (text == null) {
            return null;
        }
        Matcher matcher = PATTERN.matcher(text.trim());
        if (!matcher.matches()) {
            return null;
        }
        String days = matcher.group(1);
        int start = toMinutes(matcher.group(2), matcher.group(3));
        int end = toMinutes(matcher.group(4), matcher.group(5));
        return new LectureTime(days, start, end);
    }

    /** "09", "30" → 570 (자정부터 지난 분) */
    private static int toMinutes(String hour, String minute) {
        return Integer.parseInt(hour) * 60 + Integer.parseInt(minute);
    }

    /** 교시 규칙(정시 시작, HH:50 종료, 1~13교시 안)에 맞으면 true */
    public boolean isPeriodAligned() {
        int lastPeriodEnd = FIRST_PERIOD_START + (LAST_PERIOD - 1) * 60 + CLASS_MINUTES;
        return startMinutes % 60 == 0
                && endMinutes % 60 == CLASS_MINUTES
                && startMinutes >= FIRST_PERIOD_START
                && endMinutes > startMinutes
                && endMinutes <= lastPeriodEnd;
    }

    /** 시작 교시 (09:00 → 1) */
    public int firstPeriod() {
        return (startMinutes - FIRST_PERIOD_START) / 60 + 1;
    }

    /** 연속 교시 수 (09:00-10:50 → 2) */
    public int periodCount() {
        return (endMinutes - startMinutes + BREAK_MINUTES) / 60;
    }

    /** 같은 요일이 있고 시간이 겹치면 true (끝나는 시각 = 시작 시각은 겹치지 않음) */
    public boolean overlaps(LectureTime other) {
        boolean hasSameDay = false;
        for (char day : days.toCharArray()) {
            if (other.days.indexOf(day) >= 0) {
                hasSameDay = true;
                break;
            }
        }
        boolean timeOverlaps = startMinutes < other.endMinutes && other.startMinutes < endMinutes;
        return hasSameDay && timeOverlaps;
    }
}
