package com.example.haksa.domain;

import jakarta.persistence.*;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** 로그인 계정. 관리자(ADMIN) 또는 학생(STUDENT, 회원가입으로 생성) */
@Entity
@Table(name = "app_user")
public class AppUser {

    public enum Role { ADMIN, STUDENT }

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "app_user_seq")
    @SequenceGenerator(name = "app_user_seq", sequenceName = "APP_USER_SEQ", allocationSize = 1)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String username;

    /** BCrypt 해시 */
    @Column(nullable = false, length = 100)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Role role;

    @Column(name = "display_name", nullable = false, length = 50)
    private String displayName;

    /** 학생 계정이면 student.id */
    @Column(name = "student_id", unique = true)
    private Long studentId;

    /** 생년월일 (회원가입 계정만) */
    @Column(name = "birth_date")
    private LocalDate birthDate;

    /** 주민등록번호 뒷자리 첫 글자 (1~8, 성별·세기 구분) */
    @Column(name = "gender_code", length = 1)
    private String genderCode;

    /** 휴대폰번호 숫자만 (예: 01012345678), 문자 인증을 거친 번호. 계정당 1개, 중복 불가 */
    @Column(unique = true, length = 11)
    private String phone;

    /** 연속 로그인 실패 횟수 */
    @Column(name = "failed_login_count")
    private Integer failedLoginCount;

    /** 로그인 잠금 해제 시각 */
    @Column(name = "locked_until")
    private LocalDateTime lockedUntil;

    protected AppUser() {
    }

    public AppUser(String username, String password, Role role, String displayName, Long studentId) {
        this.username = username;
        this.password = password;
        this.role = role;
        this.displayName = displayName;
        this.studentId = studentId;
    }

    public void setPersonalInfo(LocalDate birthDate, String genderCode, String phone) {
        this.birthDate = birthDate;
        this.genderCode = genderCode;
        this.phone = phone;
    }

    public boolean isLocked(LocalDateTime now) {
        return lockedUntil != null && lockedUntil.isAfter(now);
    }

    /** 로그인 실패를 기록한다. maxFailures 번째 실패면 lockFor 만큼 잠그고 true 를 돌려준다. */
    public boolean recordLoginFailure(int maxFailures, Duration lockFor, LocalDateTime now) {
        int previousCount = (failedLoginCount == null) ? 0 : failedLoginCount;
        int newCount = previousCount + 1;
        if (newCount >= maxFailures) {
            this.failedLoginCount = 0;
            this.lockedUntil = now.plus(lockFor);
            return true;
        }
        this.failedLoginCount = newCount;
        return false;
    }

    public void clearLoginFailures() {
        this.failedLoginCount = 0;
        this.lockedUntil = null;
    }

    /** encodedPassword: BCrypt 로 암호화한 비밀번호 */
    public void changePassword(String encodedPassword) {
        this.password = encodedPassword;
    }

    /** 학생 정보 수정 시 표시 이름을 맞춘다 */
    public void syncName(String name) {
        this.displayName = name;
    }

    public Long getId() { return id; }
    public String getUsername() { return username; }
    public String getPassword() { return password; }
    public Role getRole() { return role; }
    public String getDisplayName() { return displayName; }
    public Long getStudentId() { return studentId; }
    public LocalDate getBirthDate() { return birthDate; }
    public String getGenderCode() { return genderCode; }
    public String getPhone() { return phone; }
    public Integer getFailedLoginCount() { return failedLoginCount; }
    public LocalDateTime getLockedUntil() { return lockedUntil; }
}
