package com.example.haksa.domain;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class LectureTimeTest {

    @Test
    void parse() {
        LectureTime t = LectureTime.parse("월수 10:30-11:45");
        assertNotNull(t);
        assertEquals("월수", t.days());
        assertEquals(630, t.startMinutes());
        assertEquals(705, t.endMinutes());
        assertNull(LectureTime.parse("월수 10:30"));
        assertNull(LectureTime.parse("일 10:00-11:00"));
    }

    @Test
    void overlaps() {
        LectureTime a = LectureTime.parse("월수 10:30-11:45");
        assertTrue(a.overlaps(LectureTime.parse("수 11:00-12:00")));
        assertFalse(a.overlaps(LectureTime.parse("화목 10:30-11:45")));   // 요일 다름
        assertFalse(a.overlaps(LectureTime.parse("월 11:45-13:00")));     // 끝나자마자 시작
        assertFalse(a.overlaps(LectureTime.parse("월 09:00-10:30")));
    }
}
