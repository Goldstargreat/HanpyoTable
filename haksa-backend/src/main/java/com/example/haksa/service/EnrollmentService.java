package com.example.haksa.service;

import com.example.haksa.domain.Course;
import com.example.haksa.domain.Enrollment;
import com.example.haksa.domain.LectureTime;
import com.example.haksa.domain.Student;
import com.example.haksa.exception.BusinessException;
import com.example.haksa.repository.EnrollmentRepository;
import com.example.haksa.security.CurrentUser;
import com.example.haksa.security.LoginUser;
import com.example.haksa.web.dto.EnrollmentRequest;
import com.example.haksa.web.dto.EnrollmentResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

/** 수강 신청 / 취소 / 성적 입력 */
@Service
@Transactional(readOnly = true)
public class EnrollmentService {

    /** 학기당 최대 신청 학점 */
    public static final int MAX_CREDITS = 25;
    public static final Set<String> GRADES = Set.of("A+", "A0", "B+", "B0", "C+", "C0", "D+", "D0", "F");

    private static final String APPROVAL_HINT = " 꼭 들어야 한다면 승인 요청을 보내 주세요.";

    private final EnrollmentRepository enrollmentRepository;
    private final StudentService studentService;
    private final CourseService courseService;

    public EnrollmentService(EnrollmentRepository enrollmentRepository, StudentService studentService,
                             CourseService courseService) {
        this.enrollmentRepository = enrollmentRepository;
        this.studentService = studentService;
        this.courseService = courseService;
    }

    /** 관리자는 전체 수강 내역을, 학생은 본인 수강 내역만 본다. */
    public List<EnrollmentResponse> findAll() {
        LoginUser user = CurrentUser.get();
        List<Enrollment> enrollments;
        if (user.isAdmin()) {
            enrollments = enrollmentRepository.findAllWithStudentAndCourse();
        } else {
            enrollments = enrollmentRepository.findByStudentIdWithCourse(user.getStudentId());
        }
        return enrollments.stream().map(EnrollmentResponse::from).toList();
    }

    /**
     * 수강 신청. 아래 규칙을 검사하고, 하나라도 어기면 예외를 던진다.
     * - 기본 규칙: 재학생만, 같은 과목 중복 신청 불가, 시간 중복 불가 (승인을 받아도 예외 없음)
     * - 예외 규칙: 정원, 최대 학점 (학생이 어기면 관리자 승인 요청을 보낼 수 있다 → ApprovalRequestService)
     *   관리자가 대신 신청할 때는 승인 권한이 있으므로 예외 규칙을 검사하지 않는다.
     */
    @Transactional
    public EnrollmentResponse enroll(EnrollmentRequest request) {
        CurrentUser.checkOwnStudent(request.studentId());
        Student student = studentService.get(request.studentId());
        Course course = courseService.get(request.courseId());

        checkBasicRules(student, course);
        if (CurrentUser.get().isAdmin()) {
            return EnrollmentResponse.from(save(student, course));
        }
        if (isFull(course)) {
            throw BusinessException.conflict("'" + course.getName() + "' 과목은 정원이 마감되었습니다." + APPROVAL_HINT);
        }
        if (exceedsMaxCredits(student, course)) {
            throw BusinessException.badRequest("최대 신청 학점(" + MAX_CREDITS + "학점)을 초과합니다." + APPROVAL_HINT);
        }

        return EnrollmentResponse.from(save(student, course));
    }

    /** 수강 취소. 학생은 성적이 입력된 과목을 취소할 수 없다. (관리자는 가능) */
    @Transactional
    public void drop(Long id) {
        Enrollment enrollment = get(id);
        CurrentUser.checkOwnStudent(enrollment.getStudent().getId());

        boolean hasGrade = enrollment.getGrade() != null;
        if (hasGrade && !CurrentUser.get().isAdmin()) {
            throw BusinessException.badRequest("성적이 입력된 과목은 취소할 수 없습니다. 학사 담당자에게 문의하세요.");
        }
        enrollmentRepository.delete(enrollment);
    }

    /** 성적 입력·수정. 빈 값이면 미입력(null)으로 되돌린다. */
    @Transactional
    public EnrollmentResponse changeGrade(Long id, String grade) {
        Enrollment enrollment = get(id);

        String newGrade = null;
        if (grade != null && !grade.isBlank()) {
            newGrade = grade.trim();
        }
        if (newGrade != null && !GRADES.contains(newGrade)) {
            throw BusinessException.badRequest("올바르지 않은 성적입니다: " + newGrade);
        }

        enrollment.changeGrade(newGrade);
        return EnrollmentResponse.from(enrollment);
    }

    // ===== 수강 신청 규칙 (ApprovalRequestService 에서도 쓴다) =====

    /** 승인을 받아도 예외가 없는 규칙: 재학생, 중복 신청, 시간 중복 */
    void checkBasicRules(Student student, Course course) {
        checkActiveStudent(student);
        checkNotAlreadyEnrolled(student, course);
        checkTimeConflict(student, course);
    }

    /** 정원이 다 찼는지 */
    boolean isFull(Course course) {
        long enrolledCount = enrollmentRepository.countByCourseId(course.getId());
        return enrolledCount >= course.getCapacity();
    }

    /** 이 과목을 더하면 최대 학점을 넘는지 */
    boolean exceedsMaxCredits(Student student, Course course) {
        int currentCredits = enrollmentRepository.sumCreditsByStudentId(student.getId());
        return currentCredits + course.getCredits() > MAX_CREDITS;
    }

    /** 수강 기록 저장 (규칙 검사는 부르는 쪽에서 한다) */
    Enrollment save(Student student, Course course) {
        return enrollmentRepository.save(new Enrollment(student, course));
    }

    private void checkActiveStudent(Student student) {
        if (!student.isActive()) {
            throw BusinessException.badRequest(student.getStatus() + " 상태의 학생은 수강 신청할 수 없습니다.");
        }
    }

    private void checkNotAlreadyEnrolled(Student student, Course course) {
        if (enrollmentRepository.existsByStudentIdAndCourseId(student.getId(), course.getId())) {
            throw BusinessException.conflict("이미 신청한 과목입니다.");
        }
    }

    /** 이미 신청한 과목 중 시간이 겹치는 과목이 있으면 예외 */
    private void checkTimeConflict(Student student, Course course) {
        LectureTime newTime = LectureTime.parse(course.getTime());
        if (newTime == null) {
            return; // 시간 정보가 없는 과목은 겹침 검사를 하지 않는다.
        }
        for (Enrollment myEnrollment : enrollmentRepository.findByStudentIdWithCourse(student.getId())) {
            Course myCourse = myEnrollment.getCourse();
            LectureTime myTime = LectureTime.parse(myCourse.getTime());
            if (myTime != null && newTime.overlaps(myTime)) {
                throw BusinessException.conflict(
                        "'" + myCourse.getName() + "' (" + myCourse.getTime() + ") 과목과 시간이 겹칩니다.");
            }
        }
    }

    private Enrollment get(Long id) {
        return enrollmentRepository.findById(id)
                .orElseThrow(() -> BusinessException.notFound("수강 내역"));
    }
}
