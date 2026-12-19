package com.example.haksa.web.dto;

import com.example.haksa.domain.Course;

public record CourseResponse(Long id, String code, String name, String professor, int credits, int capacity,
                             String time, long enrolledCount) {

    public static CourseResponse from(Course course, long enrolledCount) {
        return new CourseResponse(course.getId(), course.getCode(), course.getName(), course.getProfessor(),
                course.getCredits(), course.getCapacity(), course.getTime(), enrolledCount);
    }
}
