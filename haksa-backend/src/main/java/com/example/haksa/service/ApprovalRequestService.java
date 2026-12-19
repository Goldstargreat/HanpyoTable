package com.example.haksa.service;

import com.example.haksa.domain.ApprovalRequest;
import com.example.haksa.domain.Course;
import com.example.haksa.domain.Student;
import com.example.haksa.exception.BusinessException;
import com.example.haksa.repository.ApprovalRequestRepository;
import com.example.haksa.security.CurrentUser;
import com.example.haksa.security.LoginUser;
import com.example.haksa.web.dto.ApprovalCreateRequest;
import com.example.haksa.web.dto.ApprovalResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 수강 신청 승인 요청 (예외만 승인제).
 * 정원 마감·최대 학점 초과로 바로 신청할 수 없을 때만 학생이 요청하고, 관리자가 승인·거절한다.
 * 재학생 여부, 중복 신청, 시간 중복은 승인을 받아도 예외가 없으므로 요청 단계에서 막는다.
 */
@Service
@Transactional(readOnly = true)
public class ApprovalRequestService {

    private final ApprovalRequestRepository approvalRequestRepository;
    private final EnrollmentService enrollmentService;
    private final StudentService studentService;
    private final CourseService courseService;

    public ApprovalRequestService(ApprovalRequestRepository approvalRequestRepository,
                                  EnrollmentService enrollmentService,
                                  StudentService studentService,
                                  CourseService courseService) {
        this.approvalRequestRepository = approvalRequestRepository;
        this.enrollmentService = enrollmentService;
        this.studentService = studentService;
        this.courseService = courseService;
    }

    /** 관리자는 전체 요청을, 학생은 본인 요청만 본다. (최근 것부터) */
    public List<ApprovalResponse> findAll() {
        LoginUser user = CurrentUser.get();
        List<ApprovalRequest> requests;
        if (user.isAdmin()) {
            requests = approvalRequestRepository.findAllWithStudentAndCourse();
        } else {
            requests = approvalRequestRepository.findByStudentIdWithCourse(user.getStudentId());
        }
        return requests.stream().map(ApprovalResponse::from).toList();
    }

    /** 승인 요청 보내기 */
    @Transactional
    public ApprovalResponse create(ApprovalCreateRequest request) {
        CurrentUser.checkOwnStudent(request.studentId());
        Student student = studentService.get(request.studentId());
        Course course = courseService.get(request.courseId());

        enrollmentService.checkBasicRules(student, course);

        boolean overCapacity = enrollmentService.isFull(course);
        boolean overCredits = enrollmentService.exceedsMaxCredits(student, course);
        if (!overCapacity && !overCredits) {
            throw BusinessException.badRequest("정원과 학점에 여유가 있어 바로 수강 신청할 수 있습니다.");
        }

        boolean alreadyRequested = approvalRequestRepository.existsByStudentIdAndCourseIdAndStatus(
                student.getId(), course.getId(), ApprovalRequest.Status.PENDING);
        if (alreadyRequested) {
            throw BusinessException.conflict("이미 승인 요청을 보낸 과목입니다. 관리자 처리를 기다려 주세요.");
        }

        ApprovalRequest approvalRequest = new ApprovalRequest(student, course, overCapacity, overCredits,
                request.reason().trim(), LocalDateTime.now());
        return ApprovalResponse.from(approvalRequestRepository.save(approvalRequest));
    }

    /** 학생이 대기 중인 요청을 취소한다. */
    @Transactional
    public void cancel(Long id) {
        ApprovalRequest request = getPending(id);
        CurrentUser.checkOwnStudent(request.getStudent().getId());
        approvalRequestRepository.delete(request);
    }

    /**
     * 관리자 승인: 정원·최대 학점 검사 없이 수강 신청을 만든다.
     * 요청한 뒤에 상황이 바뀌었을 수 있으므로 기본 규칙(재학생, 중복, 시간 중복)은 다시 검사한다.
     */
    @Transactional
    public ApprovalResponse approve(Long id, String comment) {
        ApprovalRequest request = getPending(id);
        enrollmentService.checkBasicRules(request.getStudent(), request.getCourse());
        enrollmentService.save(request.getStudent(), request.getCourse());
        request.approve(trimToNull(comment), LocalDateTime.now());
        return ApprovalResponse.from(request);
    }

    /** 관리자 거절 */
    @Transactional
    public ApprovalResponse reject(Long id, String comment) {
        ApprovalRequest request = getPending(id);
        request.reject(trimToNull(comment), LocalDateTime.now());
        return ApprovalResponse.from(request);
    }

    /** 대기 중인 요청만 처리할 수 있다. */
    private ApprovalRequest getPending(Long id) {
        ApprovalRequest request = approvalRequestRepository.findById(id)
                .orElseThrow(() -> BusinessException.notFound("승인 요청"));
        if (!request.isPending()) {
            throw BusinessException.badRequest("이미 처리된 요청입니다.");
        }
        return request;
    }

    private static String trimToNull(String text) {
        if (text == null || text.isBlank()) {
            return null;
        }
        return text.trim();
    }
}
