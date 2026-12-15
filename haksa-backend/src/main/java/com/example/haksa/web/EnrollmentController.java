package com.example.haksa.web;

import com.example.haksa.service.EnrollmentService;
import com.example.haksa.web.dto.EnrollmentRequest;
import com.example.haksa.web.dto.EnrollmentResponse;
import com.example.haksa.web.dto.GradeRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/enrollments")
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @GetMapping
    public List<EnrollmentResponse> list() {
        return enrollmentService.findAll();
    }

    /** 수강 신청 */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EnrollmentResponse enroll(@Valid @RequestBody EnrollmentRequest req) {
        return enrollmentService.enroll(req);
    }

    /** 수강 취소 */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void drop(@PathVariable Long id) {
        enrollmentService.drop(id);
    }

    /** 성적 입력/수정 */
    @PatchMapping("/{id}/grade")
    public EnrollmentResponse changeGrade(@PathVariable Long id, @RequestBody GradeRequest req) {
        return enrollmentService.changeGrade(id, req.grade());
    }
}
