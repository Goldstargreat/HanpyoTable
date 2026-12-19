package com.example.haksa.web.dto;

import com.example.haksa.domain.Enrollment;

public record EnrollmentResponse(Long id, Long studentId, Long courseId, String grade) {

    public static EnrollmentResponse from(Enrollment enrollment) {
        return new EnrollmentResponse(enrollment.getId(), enrollment.getStudent().getId(),
                enrollment.getCourse().getId(), enrollment.getGrade());
    }
}
