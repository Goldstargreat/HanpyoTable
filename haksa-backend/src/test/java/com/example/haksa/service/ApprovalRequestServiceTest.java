package com.example.haksa.service;

import com.example.haksa.domain.AppUser;
import com.example.haksa.domain.Course;
import com.example.haksa.domain.Student;
import com.example.haksa.exception.BusinessException;
import com.example.haksa.repository.CourseRepository;
import com.example.haksa.repository.EnrollmentRepository;
import com.example.haksa.repository.StudentRepository;
import com.example.haksa.security.LoginUser;
import com.example.haksa.web.dto.ApprovalCreateRequest;
import com.example.haksa.web.dto.ApprovalResponse;
import com.example.haksa.web.dto.EnrollmentRequest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.junit.jupiter.api.Assertions.*;

/** 예외만 승인제: 정원 마감·학점 초과일 때만 승인 요청 → 관리자 승인·거절 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:approvaldb",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "haksa.admin.username=admin",
        "haksa.admin.password=test-only"})
class ApprovalRequestServiceTest {

    @Autowired ApprovalRequestService approvalRequestService;
    @Autowired EnrollmentService enrollmentService;
    @Autowired StudentRepository studentRepository;
    @Autowired CourseRepository courseRepository;
    @Autowired EnrollmentRepository enrollmentRepository;

    @AfterEach
    void logout() {
        SecurityContextHolder.clearContext();
    }

    /** 예시 데이터의 차가을: 이미 25학점(최대)을 듣고 있다. */
    @Test
    void overCreditsRequestThenApproveOrReject() {
        Student gaeul = student("2501110312");
        Course writing = course("GEN100");   // 대학글쓰기 수 13:00-14:50 (2학점)
        Course business = course("BUS101");  // 경영학원론 수 15:00-17:50

        loginAsStudent(gaeul);
        // 바로 신청하면 학점 초과로 거절된다.
        var error = assertThrows(BusinessException.class,
                () -> enrollmentService.enroll(new EnrollmentRequest(gaeul.getId(), writing.getId())));
        assertTrue(error.getMessage().contains("승인 요청"));

        // 승인 요청은 받아 준다.
        ApprovalResponse request = approvalRequestService.create(
                new ApprovalCreateRequest(gaeul.getId(), writing.getId(), "졸업 필수 교양입니다."));
        assertEquals("PENDING", request.status());
        assertTrue(request.overCredits());
        assertFalse(request.overCapacity());

        // 같은 과목을 또 요청할 수는 없다.
        assertThrows(BusinessException.class, () -> approvalRequestService.create(
                new ApprovalCreateRequest(gaeul.getId(), writing.getId(), "다시 요청")));

        // 관리자가 승인하면 수강 신청이 만들어진다.
        loginAsAdmin();
        ApprovalResponse approved = approvalRequestService.approve(request.id(), "승인합니다.");
        assertEquals("APPROVED", approved.status());
        assertTrue(enrollmentRepository.existsByStudentIdAndCourseId(gaeul.getId(), writing.getId()));
        // 이미 처리된 요청은 다시 처리할 수 없다.
        assertThrows(BusinessException.class, () -> approvalRequestService.approve(request.id(), null));

        // 거절하면 수강 신청은 만들어지지 않는다.
        loginAsStudent(gaeul);
        ApprovalResponse second = approvalRequestService.create(
                new ApprovalCreateRequest(gaeul.getId(), business.getId(), "부전공 과목입니다."));
        loginAsAdmin();
        ApprovalResponse rejected = approvalRequestService.reject(second.id(), "학점이 너무 많습니다.");
        assertEquals("REJECTED", rejected.status());
        assertEquals("학점이 너무 많습니다.", rejected.adminComment());
        assertFalse(enrollmentRepository.existsByStudentIdAndCourseId(gaeul.getId(), business.getId()));
    }

    /** 관리자가 대신 신청하면 최대 학점을 넘어도 승인 없이 바로 신청된다. 시간 겹침은 관리자도 안 된다. */
    @Test
    void adminEnrollsDirectlyWithoutApproval() {
        Student jiwoo = student("2301110128"); // 한지우: 16학점 (월·화·수 오전, 화·목·금 오후)

        loginAsAdmin();
        // 대학글쓰기(수 13:00, 2) + 경영학원론(수 15:00, 3) + 자료구조(금 09:00, 3) + 선형대수(목 09:00, 3) = 27학점
        for (String code : new String[] {"GEN100", "BUS101", "CSE201", "MAT210"}) {
            enrollmentService.enroll(new EnrollmentRequest(jiwoo.getId(), course(code).getId()));
        }
        assertEquals(27, enrollmentRepository.sumCreditsByStudentId(jiwoo.getId()));

        // 회로이론(월 09:00-12:50)은 이미 듣는 통신이론(월 09:00-11:50)과 겹친다.
        var error = assertThrows(BusinessException.class,
                () -> enrollmentService.enroll(new EnrollmentRequest(jiwoo.getId(), course("EEE220").getId())));
        assertTrue(error.getMessage().contains("시간이 겹칩니다"));
    }

    @Test
    void timeConflictCannotBeRequested() {
        Student gaeul = student("2501110312");
        Course communication = course("EEE340"); // 통신이론 월 09:00-11:50 → 회로이론(월 09:00-12:50)과 겹침

        loginAsStudent(gaeul);
        var error = assertThrows(BusinessException.class, () -> approvalRequestService.create(
                new ApprovalCreateRequest(gaeul.getId(), communication.getId(), "듣고 싶습니다.")));
        assertTrue(error.getMessage().contains("시간이 겹칩니다"));
    }

    @Test
    void noExceptionMeansEnrollDirectly() {
        Student haeun = student("2501110205"); // 최하은: 5학점만 듣고 있다.
        Course algebra = course("MAT210");

        loginAsStudent(haeun);
        var error = assertThrows(BusinessException.class, () -> approvalRequestService.create(
                new ApprovalCreateRequest(haeun.getId(), algebra.getId(), "요청")));
        assertTrue(error.getMessage().contains("바로 수강 신청"));
    }

    @Test
    void studentCannotRequestForOthers() {
        Student gaeul = student("2501110312");
        Student haeun = student("2501110205");

        loginAsStudent(gaeul);
        assertThrows(BusinessException.class, () -> approvalRequestService.create(
                new ApprovalCreateRequest(haeun.getId(), course("MAT210").getId(), "대신 요청")));
    }

    // ===== 도우미 =====

    private Student student(String studentNo) {
        return studentRepository.findByStudentNo(studentNo).orElseThrow();
    }

    private Course course(String code) {
        return courseRepository.findAll().stream()
                .filter(course -> course.getCode().equals(code))
                .findFirst()
                .orElseThrow();
    }

    private void loginAsStudent(Student student) {
        login(new AppUser("test-" + student.getStudentNo(), "x", AppUser.Role.STUDENT, student.getName(), student.getId()));
    }

    private void loginAsAdmin() {
        login(new AppUser("test-admin", "x", AppUser.Role.ADMIN, "관리자", null));
    }

    private void login(AppUser user) {
        LoginUser loginUser = new LoginUser(user);
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(loginUser, null, loginUser.getAuthorities()));
    }
}
