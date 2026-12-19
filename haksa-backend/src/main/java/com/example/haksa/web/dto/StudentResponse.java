package com.example.haksa.web.dto;

import com.example.haksa.domain.Student;

public record StudentResponse(Long id, String studentNo, String name, String dept, int year, String status, String email) {

    public static StudentResponse from(Student student) {
        return new StudentResponse(student.getId(), student.getStudentNo(), student.getName(), student.getDept(),
                student.getYear(), student.getStatus(), student.getEmail());
    }
}
