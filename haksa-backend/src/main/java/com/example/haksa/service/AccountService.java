package com.example.haksa.service;

import com.example.haksa.domain.AppUser;
import com.example.haksa.domain.PhoneVerification.Purpose;
import com.example.haksa.domain.Student;
import com.example.haksa.exception.BusinessException;
import com.example.haksa.repository.AppUserRepository;
import com.example.haksa.repository.StudentRepository;
import com.example.haksa.security.LoginUser;
import com.example.haksa.security.PersonalInfo;
import com.example.haksa.web.dto.FindIdRequest;
import com.example.haksa.web.dto.FindIdResponse;
import com.example.haksa.web.dto.MeResponse;
import com.example.haksa.web.dto.ResetPasswordRequest;
import com.example.haksa.web.dto.SignupRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * 회원가입 / 아이디 찾기 / 비밀번호 재설정·변경 / 로그인 실패 잠금.
 * 본인확인: 이름 + 생년월일 + 주민등록번호 뒷자리 첫 글자 + 휴대폰 문자 인증.
 * (주민등록번호 전체는 수집 근거가 없어 받지 않는다)
 */
@Service
@Transactional(readOnly = true)
public class AccountService {

    /** 본인확인에 실패했을 때, 어떤 항목이 틀렸는지는 알려 주지 않는다. */
    private static final String NOT_MATCHED_MESSAGE = "입력하신 정보와 일치하는 회원이 없습니다.";
    private static final String INVALID_BIRTH_MESSAGE = "생년월일 또는 주민등록번호 뒷자리 첫 글자가 올바르지 않습니다.";
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");

    private final AppUserRepository appUserRepository;
    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;
    private final PhoneVerificationService phoneVerificationService;
    private final int maxLoginFailures;
    private final Duration lockDuration;

    public AccountService(AppUserRepository appUserRepository, StudentRepository studentRepository,
                          PasswordEncoder passwordEncoder, PhoneVerificationService phoneVerificationService,
                          @Value("${haksa.login.max-failures}") int maxLoginFailures,
                          @Value("${haksa.login.lock-minutes}") long lockMinutes) {
        this.appUserRepository = appUserRepository;
        this.studentRepository = studentRepository;
        this.passwordEncoder = passwordEncoder;
        this.phoneVerificationService = phoneVerificationService;
        this.maxLoginFailures = maxLoginFailures;
        this.lockDuration = Duration.ofMinutes(lockMinutes);
    }

    // ===== 회원가입 =====

    @Transactional
    public void signup(SignupRequest request) {
        String phone = PersonalInfo.digits(request.phone());
        LocalDate birthDate = PersonalInfo.toBirthDate(request.birth(), request.genderCode());
        if (birthDate == null) {
            throw BusinessException.badRequest(INVALID_BIRTH_MESSAGE);
        }
        phoneVerificationService.check(request.verificationToken(), phone, Purpose.SIGNUP);

        if (appUserRepository.existsByUsername(request.username())) {
            throw BusinessException.conflict("이미 사용 중인 아이디입니다.");
        }
        Student student = findRegisteredStudent(request.studentNo(), request.name());
        if (appUserRepository.existsByStudentId(student.getId())) {
            throw BusinessException.conflict("이미 가입된 학번입니다. 아이디 찾기를 이용하세요.");
        }
        if (appUserRepository.existsByPhone(phone)) {
            throw BusinessException.conflict("이미 가입된 휴대폰번호입니다. 아이디 찾기를 이용하세요.");
        }

        AppUser user = new AppUser(request.username(), passwordEncoder.encode(request.password()),
                AppUser.Role.STUDENT, student.getName(), student.getId());
        user.setPersonalInfo(birthDate, request.genderCode(), phone);
        appUserRepository.save(user);
        phoneVerificationService.consume(request.verificationToken());
    }

    /** 로그인 사용자 정보. 학생 계정이면 학번도 함께 담는다. (화면의 학생 사진 파일 이름에 쓴다) */
    public MeResponse toMeResponse(LoginUser user) {
        String studentNo = null;
        if (user.getStudentId() != null) {
            studentNo = studentRepository.findById(user.getStudentId())
                    .map(Student::getStudentNo)
                    .orElse(null);
        }
        return MeResponse.from(user, studentNo);
    }

    public boolean isUsernameAvailable(String username) {
        return !appUserRepository.existsByUsername(username);
    }

    /** 관리자가 등록해 둔 학생 중 학번과 이름이 모두 맞는 학생을 찾는다. */
    private Student findRegisteredStudent(String studentNo, String name) {
        return studentRepository.findByStudentNo(studentNo)
                .filter(student -> student.getName().equals(name.trim()))
                .orElseThrow(() -> BusinessException.badRequest(
                        "학번과 이름이 학적 정보와 일치하지 않습니다. 학사 담당자에게 문의하세요."));
    }

    // ===== 아이디 찾기 / 비밀번호 재설정·변경 =====

    @Transactional
    public FindIdResponse findId(FindIdRequest request) {
        phoneVerificationService.check(request.verificationToken(), request.phone(), Purpose.FIND_ID);
        AppUser user = verifyIdentity(request.name(), request.birth(), request.genderCode(), request.phone());
        phoneVerificationService.consume(request.verificationToken());
        return new FindIdResponse(user.getUsername());
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        phoneVerificationService.check(request.verificationToken(), request.phone(), Purpose.RESET_PW);
        AppUser user = verifyIdentity(request.name(), request.birth(), request.genderCode(), request.phone());
        if (!user.getUsername().equals(request.username().trim())) {
            throw new BusinessException(HttpStatus.NOT_FOUND, NOT_MATCHED_MESSAGE);
        }
        user.changePassword(passwordEncoder.encode(request.newPassword()));
        user.clearLoginFailures(); // 본인확인을 거쳤으니 로그인 잠금도 풀어 준다.
        phoneVerificationService.consume(request.verificationToken());
    }

    /** 로그인한 사용자가 현재 비밀번호를 확인한 뒤 새 비밀번호로 바꾼다. */
    @Transactional
    public void changePassword(Long userId, String currentPassword, String newPassword) {
        AppUser user = appUserRepository.findById(userId)
                .orElseThrow(() -> BusinessException.notFound("계정"));
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw BusinessException.badRequest("현재 비밀번호가 올바르지 않습니다.");
        }
        user.changePassword(passwordEncoder.encode(newPassword));
    }

    /** 문자 인증한 휴대폰번호의 계정이 이름·생년월일·성별코드와 모두 맞는지 확인한다. */
    private AppUser verifyIdentity(String name, String birth, String genderCode, String phone) {
        LocalDate birthDate = PersonalInfo.toBirthDate(birth, genderCode);
        if (birthDate == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND, NOT_MATCHED_MESSAGE);
        }
        return appUserRepository.findByPhone(PersonalInfo.digits(phone))
                .filter(user -> birthDate.equals(user.getBirthDate()))
                .filter(user -> genderCode.equals(user.getGenderCode()))
                .filter(user -> user.getDisplayName().equals(name.trim()))
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, NOT_MATCHED_MESSAGE));
    }

    // ===== 로그인 실패 잠금 =====

    /** 잠긴 계정이면 예외를 던진다. */
    public void checkNotLocked(String username) {
        appUserRepository.findByUsername(username).ifPresent(user -> {
            if (user.isLocked(LocalDateTime.now())) {
                String unlockTime = user.getLockedUntil().format(TIME_FORMAT);
                throw new BusinessException(HttpStatus.LOCKED, "로그인을 " + maxLoginFailures + "회 실패해 "
                        + unlockTime + "까지 잠겼습니다. 비밀번호 찾기로 바로 풀 수 있습니다.");
            }
        });
    }

    /** 로그인 실패를 기록하고, 화면에 보여 줄 메시지를 돌려준다. */
    @Transactional
    public String recordLoginFailure(String username) {
        appUserRepository.findByUsername(username)
                .ifPresent(user -> user.recordLoginFailure(maxLoginFailures, lockDuration, LocalDateTime.now()));

        // 없는 아이디와 있는 아이디의 메시지를 같게 해서, 아이디가 있는지 없는지 드러나지 않게 한다.
        return "아이디 또는 비밀번호가 올바르지 않습니다. (" + maxLoginFailures + "회 연속 실패 시 "
                + lockDuration.toMinutes() + "분간 잠김)";
    }

    @Transactional
    public void clearLoginFailures(String username) {
        appUserRepository.findByUsername(username).ifPresent(AppUser::clearLoginFailures);
    }
}
