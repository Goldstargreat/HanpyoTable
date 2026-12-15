package com.example.haksa.config;

import com.example.haksa.domain.AppUser;
import com.example.haksa.domain.Course;
import com.example.haksa.domain.Enrollment;
import com.example.haksa.domain.Student;
import com.example.haksa.repository.AppUserRepository;
import com.example.haksa.repository.CourseRepository;
import com.example.haksa.repository.EnrollmentRepository;
import com.example.haksa.repository.StudentRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * DB가 비어 있으면 예시 데이터를 넣고, 관리자 계정이 없으면 만든다.
 * - 관리자: haksa.admin.username / haksa.admin.password (application.properties)
 * - 학생 계정은 회원가입으로만 만든다.
 * /api/admin/reset 으로 예시 데이터로 다시 초기화할 수 있다 (관리자 계정은 유지, 학생 계정은 삭제).
 */
@Component
public class DataInitializer implements ApplicationRunner {

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AppUserRepository appUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminUsername;
    private final String adminPassword;

    public DataInitializer(StudentRepository studentRepository, CourseRepository courseRepository,
                           EnrollmentRepository enrollmentRepository, AppUserRepository appUserRepository,
                           PasswordEncoder passwordEncoder,
                           @Value("${haksa.admin.username}") String adminUsername,
                           @Value("${haksa.admin.password}") String adminPassword) {
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.appUserRepository = appUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminUsername = adminUsername;
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (studentRepository.count() == 0 && courseRepository.count() == 0) {
            seed();
        }
        ensureAccounts();
    }

    private void ensureAccounts() {
        if (appUserRepository.findByUsername(adminUsername).isEmpty()) {
            appUserRepository.save(new AppUser(adminUsername, passwordEncoder.encode(adminPassword),
                    AppUser.Role.ADMIN, "학사관리자", null));
        }
    }

    @Transactional
    public void reset() {
        enrollmentRepository.deleteAllInBatch();
        appUserRepository.deleteAll(appUserRepository.findAll().stream()
                .filter(u -> u.getRole() == AppUser.Role.STUDENT).toList());
        studentRepository.deleteAllInBatch();
        courseRepository.deleteAllInBatch();
        seed();
        ensureAccounts();
    }

    private void seed() {
        List<Student> s = studentRepository.saveAll(List.of(
                new Student("2401110001", "김민준", "컴퓨터공학부", 3, "재학", "minjun@koreatech.ac.kr"),
                new Student("2407110012", "이서연", "산업경영학부", 2, "재학", "seoyeon@koreatech.ac.kr"),
                new Student("2303110025", "박지호", "전기·전자·통신공학부", 4, "재학", "jiho@koreatech.ac.kr"),
                new Student("2501110205", "최하은", "컴퓨터공학부", 1, "재학", "haeun@koreatech.ac.kr"),
                new Student("2201110044", "정우진", "기계공학부", 3, "휴학", "woojin@koreatech.ac.kr"),
                new Student("2405110077", "강수아", "디자인·건축공학부", 2, "재학", "sua@koreatech.ac.kr"),
                new Student("2401110215", "윤서준", "전기·전자·통신공학부", 2, "재학", "seojun@koreatech.ac.kr"),
                new Student("2301110128", "한지우", "전기·전자·통신공학부", 3, "재학", "jiwoo@koreatech.ac.kr"),
                new Student("2201110047", "오민재", "전기·전자·통신공학부", 4, "재학", "minjae@koreatech.ac.kr"),
                new Student("2501110312", "차가을", "전기·전자·통신공학부", 1, "재학", "gaeul@koreatech.ac.kr")));
        List<Course> c = courseRepository.saveAll(List.of(
                new Course("CSE201", "자료구조", "홍길동", 3, 40, "금 09:00-11:50"),
                new Course("CSE302", "운영체제", "이순신", 3, 35, "화 16:00-18:50"),
                new Course("BUS101", "경영학원론", "신사임당", 3, 60, "수 15:00-17:50"),
                new Course("MAT210", "선형대수", "정약용", 3, 45, "목 09:00-11:50"),
                new Course("GEN100", "대학글쓰기", "세종", 2, 30, "수 13:00-14:50"),
                new Course("EEE220", "회로이론", "장영실", 3, 40, "월 09:00-12:50"),
                new Course("EEE210", "디지털논리회로", "최무선", 3, 40, "화 09:00-11:50"),
                new Course("EEE240", "전자기학", "이천", 3, 40, "수 09:00-11:50"),
                new Course("EEE310", "신호및시스템", "김정호", 3, 35, "목 13:00-15:50"),
                new Course("EEE330", "전자회로", "장영실", 3, 35, "화 13:00-15:50"),
                new Course("EEE320", "마이크로프로세서", "최무선", 3, 30, "금 13:00-15:50"),
                new Course("EEE221", "기초회로실험", "장영실", 1, 30, "월 13:00-15:50"),
                // 3학년 전공
                new Course("EEE340", "통신이론", "김정호", 3, 35, "월 09:00-11:50"),
                new Course("EEE331", "전자회로실험", "장영실", 1, 25, "화 09:00-11:50"),
                new Course("EEE350", "제어공학", "이천", 3, 35, "수 09:00-11:50"),
                // 4학년 전공 (다른 학년 과목과 시간이 같아도 학생별로는 겹치지 않음)
                new Course("EEE410", "디지털통신", "김정호", 3, 30, "월 13:00-15:50"),
                new Course("EEE420", "반도체소자", "이천", 3, 30, "화 09:00-11:50"),
                new Course("EEE430", "디지털신호처리", "김정호", 3, 30, "수 13:00-15:50"),
                new Course("EEE440", "임베디드시스템", "최무선", 3, 30, "목 13:00-15:50"),
                new Course("EEE490", "캡스톤디자인", "장영실", 3, 25, "금 09:00-12:50"),
                // 1학년 전공 기초
                new Course("EEE110", "C프로그래밍", "홍길동", 3, 40, "금 09:00-11:50"),
                // 1학년 프로그래밍
                new Course("EEE120", "Java프로그래밍", "허준", 3, 40, "목 13:00-15:50"),
                new Course("EEE130", "Python프로그래밍", "김만덕", 3, 40, "금 13:00-15:50")));

        Object[][] pairs = {
                {0, 0, "A+"}, {0, 1, "B+"}, {0, 3, "A0"}, {0, 4, null},
                {1, 2, "A0"}, {1, 4, "B0"},
                {2, 5, "B+"}, {2, 3, "C+"}, {2, 1, null},
                {3, 0, null}, {3, 4, "A+"},
                {5, 4, "A0"}, {5, 2, null},
                // 윤서준(2학년)
                {6, 5, "B+"}, {6, 11, "A0"}, {6, 6, "A0"}, {6, 9, "B0"}, {6, 7, "C+"}, {6, 3, "B+"}, {6, 0, "A0"},
                // 한지우(3학년)
                {7, 12, "A+"}, {7, 13, "A+"}, {7, 9, "A0"}, {7, 14, "B+"}, {7, 8, "A0"}, {7, 10, "A+"},
                // 오민재(4학년)
                {8, 15, "B+"}, {8, 16, "A0"}, {8, 14, "B+"}, {8, 17, "B0"}, {8, 18, "A+"}, {8, 19, "A+"},
                // 차가을(1학년) - 회로이론, 기초회로실험, 전자회로, 디지털논리회로, 전자기학, C프로그래밍, 선형대수, Java프로그래밍, Python프로그래밍 (25학점)
                {9, 5, "A+"}, {9, 11, "A0"}, {9, 9, "B0"}, {9, 6, "A0"}, {9, 7, "B+"}, {9, 20, "A0"}, {9, 3, "B+"}, {9, 21, "A+"}, {9, 22, "A0"},
        };
        for (Object[] p : pairs) {
            Enrollment e = new Enrollment(s.get((int) p[0]), c.get((int) p[1]));
            e.changeGrade((String) p[2]);
            enrollmentRepository.save(e);
        }
    }
}
