package com.example.haksa.web.dto;

import com.example.haksa.domain.Course;

public record CourseResponse(Long id, String code, String name, String professor, int credits, int capacity,
                             String time, long enrolledCount) {

    public static CourseResponse from(Course c, long enrolledCount) {
        return new CourseResponse(c.getId(), c.getCode(), c.getName(), c.getProfessor(), c.getCredits(),
                c.getCapacity(), c.getTime(), enrolledCount);
    }
}
