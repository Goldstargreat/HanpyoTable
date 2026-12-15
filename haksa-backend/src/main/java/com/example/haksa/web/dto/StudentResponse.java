package com.example.haksa.web.dto;

import com.example.haksa.domain.Student;

public record StudentResponse(Long id, String studentNo, String name, String dept, int year, String status, String email) {

    public static StudentResponse from(Student s) {
        return new StudentResponse(s.getId(), s.getStudentNo(), s.getName(), s.getDept(), s.getYear(), s.getStatus(), s.getEmail());
    }
}
