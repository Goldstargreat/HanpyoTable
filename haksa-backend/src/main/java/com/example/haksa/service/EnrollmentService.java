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

@Service
@Transactional(readOnly = true)
public class EnrollmentService {

    /** 학기당 최대 신청 학점 */
    public static final int MAX_CREDITS = 25;
    public static final Set<String> GRADES = Set.of("A+", "A0", "B+", "B0", "C+", "C0", "D+", "D0", "F");

    private final EnrollmentRepository enrollmentRepository;
    private final StudentService studentService;
    private final CourseService courseService;

    public EnrollmentService(EnrollmentRepository enrollmentRepository, StudentService studentService, CourseService courseService) {
        this.enrollmentRepository = enrollmentRepository;
        this.studentService = studentService;
        this.courseService = courseService;
    }

    /** 관리자는 전체, 학생은 본인 수강 내역만 */
    public List<EnrollmentResponse> findAll() {
        LoginUser user = CurrentUser.get();
        List<Enrollment> list = user.isAdmin()
                ? enrollmentRepository.findAllWithStudentAndCourse()
                : enrollmentRepository.findByStudentIdWithCourse(user.getStudentId());
        return list.stream().map(EnrollmentResponse::from).toList();
    }

    @Transactional
    public EnrollmentResponse enroll(EnrollmentRequest req) {
        CurrentUser.checkOwnStudent(req.studentId());
        Student student = studentService.get(req.studentId());
        Course course = courseService.get(req.courseId());

        if (!student.isActive()) {
            throw BusinessException.badRequest(student.getStatus() + " 상태의 학생은 수강 신청할 수 없습니다.");
        }
        if (enrollmentRepository.existsByStudentIdAndCourseId(student.getId(), course.getId())) {
            throw BusinessException.conflict("이미 신청한 과목입니다.");
        }
        if (enrollmentRepository.countByCourseId(course.getId()) >= course.getCapacity()) {
            throw BusinessException.conflict("'" + course.getName() + "' 과목은 정원이 마감되었습니다.");
        }
        int credits = enrollmentRepository.sumCreditsByStudentId(student.getId());
        if (credits + course.getCredits() > MAX_CREDITS) {
            throw BusinessException.badRequest("최대 신청 학점(" + MAX_CREDITS + "학점)을 초과합니다.");
        }
        LectureTime time = LectureTime.parse(course.getTime());
        if (time != null) {
            for (Enrollment mine : enrollmentRepository.findByStudentIdWithCourse(student.getId())) {
                LectureTime other = LectureTime.parse(mine.getCourse().getTime());
                if (other != null && time.overlaps(other)) {
                    throw BusinessException.conflict("'" + mine.getCourse().getName() + "' (" + mine.getCourse().getTime()
                            + ") 과목과 시간이 겹칩니다.");
                }
            }
        }
        return EnrollmentResponse.from(enrollmentRepository.save(new Enrollment(student, course)));
    }

    @Transactional
    public void drop(Long id) {
        Enrollment e = get(id);
        CurrentUser.checkOwnStudent(e.getStudent().getId());
        if (e.getGrade() != null && !CurrentUser.get().isAdmin()) {
            throw BusinessException.badRequest("성적이 입력된 과목은 취소할 수 없습니다. 학사 담당자에게 문의하세요.");
        }
        enrollmentRepository.delete(e);
    }

    @Transactional
    public EnrollmentResponse changeGrade(Long id, String grade) {
        Enrollment e = get(id);
        String value = (grade == null || grade.isBlank()) ? null : grade.trim();
        if (value != null && !GRADES.contains(value)) {
            throw BusinessException.badRequest("올바르지 않은 성적입니다: " + value);
        }
        e.changeGrade(value);
        return EnrollmentResponse.from(e);
    }

    private Enrollment get(Long id) {
        return enrollmentRepository.findById(id).orElseThrow(() -> BusinessException.notFound("수강 내역"));
    }
}
