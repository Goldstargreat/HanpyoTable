package com.example.haksa.domain;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class LectureTimeTest {

    @Test
    void parse() {
        LectureTime t = LectureTime.parse("월수 09:00-10:50");
        assertNotNull(t);
        assertEquals("월수", t.days());
        assertEquals(540, t.startMinutes());
        assertEquals(650, t.endMinutes());
        assertNull(LectureTime.parse("월수 10:30"));
        assertNull(LectureTime.parse("일 10:00-11:00"));
    }

    @Test
    void periodRule() {
        // 50분 수업 + 10분 쉬는 시간: 정시 시작, HH:50 종료
        LectureTime three = LectureTime.parse("월 13:00-15:50");
        assertTrue(three.isPeriodAligned());
        assertEquals(5, three.firstPeriod());     // 13:00 = 5교시
        assertEquals(3, three.periodCount());

        assertTrue(LectureTime.parse("금 09:00-09:50").isPeriodAligned());
        assertTrue(LectureTime.parse("토 21:00-21:50").isPeriodAligned());   // 13교시
        assertFalse(LectureTime.parse("월 10:30-11:45").isPeriodAligned());  // 정시 시작 아님
        assertFalse(LectureTime.parse("월 10:00-11:00").isPeriodAligned());  // 쉬는 시간 없이 끝남
        assertFalse(LectureTime.parse("월 08:00-08:50").isPeriodAligned());  // 1교시 전
        assertFalse(LectureTime.parse("월 22:00-22:50").isPeriodAligned());  // 13교시 후
        assertFalse(LectureTime.parse("월 11:00-10:50").isPeriodAligned());  // 거꾸로
    }

    @Test
    void overlaps() {
        LectureTime a = LectureTime.parse("월 13:00-15:50");
        assertTrue(a.overlaps(LectureTime.parse("월 14:00-16:50")));
        assertFalse(a.overlaps(LectureTime.parse("화 13:00-15:50")));   // 요일 다름
        assertFalse(a.overlaps(LectureTime.parse("월 16:00-16:50")));   // 쉬는 시간 뒤 다음 교시
        assertFalse(a.overlaps(LectureTime.parse("월 09:00-12:50")));
    }
}
