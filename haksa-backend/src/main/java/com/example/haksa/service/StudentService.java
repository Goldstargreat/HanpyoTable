package com.example.haksa.service;

import com.example.haksa.domain.Student;
import com.example.haksa.exception.BusinessException;
import com.example.haksa.repository.AppUserRepository;
import com.example.haksa.repository.EnrollmentRepository;
import com.example.haksa.repository.StudentRepository;
import com.example.haksa.web.dto.StudentRequest;
import com.example.haksa.web.dto.StudentResponse;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class StudentService {

    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AppUserRepository appUserRepository;

    public StudentService(StudentRepository studentRepository, EnrollmentRepository enrollmentRepository,
                          AppUserRepository appUserRepository) {
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.appUserRepository = appUserRepository;
    }

    public List<StudentResponse> findAll() {
        return studentRepository.findAll(Sort.by("studentNo")).stream().map(StudentResponse::from).toList();
    }

    public StudentResponse findOne(Long id) {
        return StudentResponse.from(get(id));
    }

    @Transactional
    public StudentResponse create(StudentRequest req) {
        if (studentRepository.existsByStudentNo(req.studentNo())) {
            throw BusinessException.conflict("이미 존재하는 학번입니다.");
        }
        Student s = new Student(req.studentNo(), req.name().trim(), req.dept(), req.year(), req.status(), req.email().trim());
        // 로그인 계정은 학생이 직접 회원가입해서 만든다 (AccountService.signup)
        return StudentResponse.from(studentRepository.save(s));
    }

    @Transactional
    public StudentResponse update(Long id, StudentRequest req) {
        Student s = get(id);
        if (studentRepository.existsByStudentNoAndIdNot(req.studentNo(), id)) {
            throw BusinessException.conflict("이미 존재하는 학번입니다.");
        }
        s.update(req.studentNo(), req.name().trim(), req.dept(), req.year(), req.status(), req.email().trim());
        appUserRepository.findByStudentId(id).ifPresent(u -> u.syncName(s.getName()));
        return StudentResponse.from(s);
    }

    /** 학생 삭제 시 수강 기록·로그인 계정도 함께 삭제 */
    @Transactional
    public void delete(Long id) {
        Student s = get(id);
        enrollmentRepository.deleteByStudentId(id);
        appUserRepository.deleteByStudentId(id);
        studentRepository.delete(s);
    }

    Student get(Long id) {
        return studentRepository.findById(id).orElseThrow(() -> BusinessException.notFound("학생"));
    }
}
