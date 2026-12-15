package com.example.haksa.security;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

class PersonalInfoTest {

    @Test
    void birthAndGender() {
        assertEquals(LocalDate.of(2005, 3, 15), PersonalInfo.toBirthDate("050315", "4"));
        assertEquals(LocalDate.of(1999, 12, 31), PersonalInfo.toBirthDate("991231", "1"));
        assertEquals(LocalDate.of(1999, 12, 31), PersonalInfo.toBirthDate("991231", "5")); // 외국인
        assertNull(PersonalInfo.toBirthDate("051315", "4"));   // 13월
        assertNull(PersonalInfo.toBirthDate("050230", "3"));   // 2월 30일
        assertNull(PersonalInfo.toBirthDate("050315", "0"));   // 성별자리 0
        assertNull(PersonalInfo.toBirthDate("990101", "3"));   // 2099년 = 미래
    }

    @Test
    void phone() {
        assertTrue(PersonalInfo.isValidPhone(PersonalInfo.digits("010-1234-5678")));
        assertTrue(PersonalInfo.isValidPhone("0111234567"));
        assertFalse(PersonalInfo.isValidPhone("0212345678"));
        assertFalse(PersonalInfo.isValidPhone("010123"));
        assertEquals("010****5678", PersonalInfo.maskPhone("01012345678"));
    }

    @Test
    void codeHash() {
        PiiCrypto c = new PiiCrypto("AcOF3tZKQ+bVwTBtB8ZwOhwvIqJiKhU71gal3wxw4V0=");
        String h = c.hash("123456");
        assertEquals(64, h.length());
        assertTrue(c.matches("123456", h));
        assertFalse(c.matches("123457", h));
    }
}
