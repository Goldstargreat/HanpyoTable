package com.example.haksa.domain;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 강의시간 문자열 "월수 10:30-11:45" 형식 해석.
 * 요일(월~토 1개 이상) + 공백 + 시작-종료(HH:mm)
 */
public record LectureTime(String days, int startMinutes, int endMinutes) {

    public static final String REGEX = "^[월화수목금토]+ ([01]\\d|2[0-3]):[0-5]\\d-([01]\\d|2[0-3]):[0-5]\\d$";
    private static final Pattern PATTERN = Pattern.compile("^([월화수목금토]+) (\\d{2}):(\\d{2})-(\\d{2}):(\\d{2})$");

    /** 형식이 맞지 않으면 null */
    public static LectureTime parse(String text) {
        if (text == null) {
            return null;
        }
        Matcher m = PATTERN.matcher(text.trim());
        if (!m.matches()) {
            return null;
        }
        int start = Integer.parseInt(m.group(2)) * 60 + Integer.parseInt(m.group(3));
        int end = Integer.parseInt(m.group(4)) * 60 + Integer.parseInt(m.group(5));
        return new LectureTime(m.group(1), start, end);
    }

    /** 같은 요일이 있고 시간이 겹치면 true (끝나는 시각 = 시작 시각은 겹치지 않음) */
    public boolean overlaps(LectureTime other) {
        boolean sameDay = days.chars().anyMatch(d -> other.days.indexOf(d) >= 0);
        return sameDay && startMinutes < other.endMinutes && other.startMinutes < endMinutes;
    }
}
