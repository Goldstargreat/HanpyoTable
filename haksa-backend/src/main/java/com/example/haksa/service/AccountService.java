package com.example.haksa.service;

import com.example.haksa.domain.AppUser;
import com.example.haksa.domain.PhoneVerification.Purpose;
import com.example.haksa.domain.Student;
import com.example.haksa.exception.BusinessException;
import com.example.haksa.repository.AppUserRepository;
import com.example.haksa.repository.StudentRepository;
import com.example.haksa.security.PersonalInfo;
import com.example.haksa.web.dto.FindIdRequest;
import com.example.haksa.web.dto.FindIdResponse;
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
 * 회원가입 / 아이디 찾기 / 비밀번호 재설정 / 로그인 실패 잠금.
 * 본인확인: 이름 + 생년월일 + 주민등록번호 뒷자리 첫 글자 + 휴대폰 문자 인증.
 * (주민등록번호 전체는 수집 근거가 없어 받지 않는다)
 */
@Service
@Transactional(readOnly = true)
public class AccountService {

    /** 본인확인 실패 시 어떤 항목이 틀렸는지 알려주지 않는다 */
    private static final String NOT_MATCHED = "입력하신 정보와 일치하는 회원이 없습니다.";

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

    @Transactional
    public void signup(SignupRequest req) {
        String phone = PersonalInfo.digits(req.phone());
        LocalDate birth = PersonalInfo.toBirthDate(req.birth(), req.genderCode());
        if (birth == null) {
            throw BusinessException.badRequest("생년월일 또는 주민등록번호 뒷자리 첫 글자가 올바르지 않습니다.");
        }
        phoneVerificationService.check(req.verificationToken(), phone, Purpose.SIGNUP);
        if (appUserRepository.existsByUsername(req.username())) {
            throw BusinessException.conflict("이미 사용 중인 아이디입니다.");
        }
        Student student = studentRepository.findByStudentNo(req.studentNo())
                .filter(s -> s.getName().equals(req.name().trim()))
                .orElseThrow(() -> BusinessException.badRequest("학번과 이름이 학적 정보와 일치하지 않습니다. 학사 담당자에게 문의하세요."));
        if (appUserRepository.existsByStudentId(student.getId())) {
            throw BusinessException.conflict("이미 가입된 학번입니다. 아이디 찾기를 이용하세요.");
        }
        if (appUserRepository.existsByPhone(phone)) {
            throw BusinessException.conflict("이미 가입된 휴대폰번호입니다. 아이디 찾기를 이용하세요.");
        }
        AppUser user = new AppUser(req.username(), passwordEncoder.encode(req.password()),
                AppUser.Role.STUDENT, student.getName(), student.getId());
        user.setPersonalInfo(birth, req.genderCode(), phone);
        appUserRepository.save(user);
        phoneVerificationService.consume(req.verificationToken());
    }

    public boolean isUsernameAvailable(String username) {
        return !appUserRepository.existsByUsername(username);
    }

    @Transactional
    public FindIdResponse findId(FindIdRequest req) {
        phoneVerificationService.check(req.verificationToken(), req.phone(), Purpose.FIND_ID);
        AppUser user = verifyIdentity(req.name(), req.birth(), req.genderCode(), req.phone());
        phoneVerificationService.consume(req.verificationToken());
        return new FindIdResponse(user.getUsername());
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        phoneVerificationService.check(req.verificationToken(), req.phone(), Purpose.RESET_PW);
        AppUser user = verifyIdentity(req.name(), req.birth(), req.genderCode(), req.phone());
        if (!user.getUsername().equals(req.username().trim())) {
            throw new BusinessException(HttpStatus.NOT_FOUND, NOT_MATCHED);
        }
        user.changePassword(passwordEncoder.encode(req.newPassword()));
        user.clearLoginFailures(); // 본인확인을 거쳤으니 로그인 잠금도 풀어준다
        phoneVerificationService.consume(req.verificationToken());
    }

    /** 문자 인증된 휴대폰번호의 계정이 이름·생년월일·성별코드와 모두 맞는지 */
    private AppUser verifyIdentity(String name, String birthInput, String genderCode, String phoneInput) {
        LocalDate birth = PersonalInfo.toBirthDate(birthInput, genderCode);
        return appUserRepository.findByPhone(PersonalInfo.digits(phoneInput))
                .filter(u -> birth != null && birth.equals(u.getBirthDate()) && genderCode.equals(u.getGenderCode()))
                .filter(u -> u.getDisplayName().equals(name.trim()))
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, NOT_MATCHED));
    }

    // ===== 로그인 실패 잠금 =====

    /** 잠긴 계정이면 예외 */
    public void checkNotLocked(String username) {
        appUserRepository.findByUsername(username).ifPresent(u -> {
            if (u.isLocked(LocalDateTime.now())) {
                throw new BusinessException(HttpStatus.LOCKED, "로그인을 " + maxLoginFailures + "회 실패해 "
                        + u.getLockedUntil().format(DateTimeFormatter.ofPattern("HH:mm"))
                        + "까지 잠겼습니다. 비밀번호 찾기로 바로 풀 수 있습니다.");
            }
        });
    }

    /** 로그인 실패 기록 후 화면에 보여줄 메시지 */
    @Transactional
    public String recordLoginFailure(String username) {
        // 없는 아이디와 있는 아이디의 메시지를 같게 해서 아이디 존재 여부가 드러나지 않게 한다
        String base = "아이디 또는 비밀번호가 올바르지 않습니다. (" + maxLoginFailures + "회 연속 실패 시 "
                + lockDuration.toMinutes() + "분간 잠김)";
        appUserRepository.findByUsername(username)
                .ifPresent(u -> u.recordLoginFailure(maxLoginFailures, lockDuration, LocalDateTime.now()));
        return base;
    }

    @Transactional
    public void clearLoginFailures(String username) {
        appUserRepository.findByUsername(username).ifPresent(AppUser::clearLoginFailures);
    }
}
