package com.example.haksa.web.dto;

import com.example.haksa.domain.Enrollment;

public record EnrollmentResponse(Long id, Long studentId, Long courseId, String grade) {

    public static EnrollmentResponse from(Enrollment e) {
        return new EnrollmentResponse(e.getId(), e.getStudent().getId(), e.getCourse().getId(), e.getGrade());
    }
}
