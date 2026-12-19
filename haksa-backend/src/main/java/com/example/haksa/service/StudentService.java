package com.example.haksa.service;

import com.example.haksa.domain.Student;
import com.example.haksa.exception.BusinessException;
import com.example.haksa.repository.AppUserRepository;
import com.example.haksa.repository.ApprovalRequestRepository;
import com.example.haksa.repository.EnrollmentRepository;
import com.example.haksa.repository.StudentRepository;
import com.example.haksa.web.dto.StudentRequest;
import com.example.haksa.web.dto.StudentResponse;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * 학생(학적 정보) 조회 / 등록 / 수정 / 삭제.
 * 로그인 계정은 여기서 만들지 않고, 학생이 직접 회원가입해서 만든다. (AccountService.signup)
 */
@Service
@Transactional(readOnly = true)
public class StudentService {

    private static final String DUPLICATE_STUDENT_NO_MESSAGE = "이미 존재하는 학번입니다.";

    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AppUserRepository appUserRepository;
    private final ApprovalRequestRepository approvalRequestRepository;

    public StudentService(StudentRepository studentRepository, EnrollmentRepository enrollmentRepository,
                          AppUserRepository appUserRepository, ApprovalRequestRepository approvalRequestRepository) {
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.appUserRepository = appUserRepository;
        this.approvalRequestRepository = approvalRequestRepository;
    }

    /** 모든 학생을 학번 순으로 */
    public List<StudentResponse> findAll() {
        return studentRepository.findAll(Sort.by("studentNo")).stream()
                .map(StudentResponse::from)
                .toList();
    }

    public StudentResponse findOne(Long id) {
        return StudentResponse.from(get(id));
    }

    @Transactional
    public StudentResponse create(StudentRequest request) {
        if (studentRepository.existsByStudentNo(request.studentNo())) {
            throw BusinessException.conflict(DUPLICATE_STUDENT_NO_MESSAGE);
        }
        Student student = new Student(request.studentNo(), request.name().trim(), request.dept(),
                request.year(), request.status(), request.email().trim());
        return StudentResponse.from(studentRepository.save(student));
    }

    @Transactional
    public StudentResponse update(Long id, StudentRequest request) {
        Student student = get(id);
        if (studentRepository.existsByStudentNoAndIdNot(request.studentNo(), id)) {
            throw BusinessException.conflict(DUPLICATE_STUDENT_NO_MESSAGE);
        }
        student.update(request.studentNo(), request.name().trim(), request.dept(),
                request.year(), request.status(), request.email().trim());

        // 이 학생의 로그인 계정이 있으면 화면에 보이는 이름도 같이 바꾼다.
        appUserRepository.findByStudentId(id).ifPresent(user -> user.syncName(student.getName()));
        return StudentResponse.from(student);
    }

    /** 학생을 삭제하면 수강 기록, 승인 요청, 로그인 계정도 함께 삭제한다. */
    @Transactional
    public void delete(Long id) {
        Student student = get(id);
        enrollmentRepository.deleteByStudentId(id);
        approvalRequestRepository.deleteByStudentId(id);
        appUserRepository.deleteByStudentId(id);
        studentRepository.delete(student);
    }

    /** id 로 학생을 찾는다. 없으면 404 */
    Student get(Long id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> BusinessException.notFound("학생"));
    }
}
