package com.example.haksa.web.dto;

/** grade 가 null 또는 빈 문자열이면 성적 미입력으로 되돌린다. */
public record GradeRequest(String grade) {
}
