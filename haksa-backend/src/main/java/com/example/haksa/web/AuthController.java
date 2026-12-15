package com.example.haksa.web;

import com.example.haksa.domain.AppUser;
import com.example.haksa.exception.BusinessException;
import com.example.haksa.repository.AppUserRepository;
import com.example.haksa.security.CurrentUser;
import com.example.haksa.service.AccountService;
import com.example.haksa.service.PhoneVerificationService;
import com.example.haksa.web.dto.SmsSendRequest;
import com.example.haksa.web.dto.SmsVerifyRequest;
import com.example.haksa.web.dto.FindIdRequest;
import com.example.haksa.web.dto.FindIdResponse;
import com.example.haksa.web.dto.ResetPasswordRequest;
import com.example.haksa.web.dto.SignupRequest;
import com.example.haksa.security.LoginUser;
import com.example.haksa.web.dto.LoginRequest;
import com.example.haksa.web.dto.MeResponse;
import com.example.haksa.web.dto.PasswordChangeRequest;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final AppUserRepository appUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final AccountService accountService;
    private final PhoneVerificationService phoneVerificationService;

    public AuthController(AuthenticationManager authenticationManager, SecurityContextRepository securityContextRepository,
                          AppUserRepository appUserRepository, PasswordEncoder passwordEncoder, AccountService accountService,
                          PhoneVerificationService phoneVerificationService) {
        this.accountService = accountService;
        this.phoneVerificationService = phoneVerificationService;
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.appUserRepository = appUserRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/login")
    public MeResponse login(@Valid @RequestBody LoginRequest req, HttpServletRequest request, HttpServletResponse response) {
        String username = req.username().trim();
        accountService.checkNotLocked(username);
        Authentication auth;
        try {
            auth = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(username, req.password()));
        } catch (AuthenticationException e) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, accountService.recordLoginFailure(username));
        }
        accountService.clearLoginFailures(username);
        // 세션 고정 공격 방지: 기존 세션을 버리고 새 세션에 인증정보 저장
        HttpSession old = request.getSession(false);
        if (old != null) {
            old.invalidate();
        }
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);
        return MeResponse.from((LoginUser) auth.getPrincipal());
    }

    /** 학생 회원가입 */
    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public void signup(@Valid @RequestBody SignupRequest req) {
        accountService.signup(req);
    }

    /** 휴대폰 인증번호 발송 */
    @PostMapping("/sms/send")
    public PhoneVerificationService.SendResult sendSms(@Valid @RequestBody SmsSendRequest req, HttpServletRequest request) {
        return phoneVerificationService.send(req.phone(), req.purpose(), request.getRemoteAddr());
    }

    /** 휴대폰 인증번호 확인 → 1회용 인증 토큰 */
    @PostMapping("/sms/verify")
    public Map<String, String> verifySms(@Valid @RequestBody SmsVerifyRequest req) {
        return Map.of("verificationToken", phoneVerificationService.verify(req.requestId(), req.code()));
    }

    /** 아이디 중복 확인 */
    @GetMapping("/check-username")
    public Map<String, Boolean> checkUsername(@RequestParam String username) {
        return Map.of("available", accountService.isUsernameAvailable(username.trim()));
    }

    /** 아이디 찾기: 이름 + 생년월일 + 성별코드 + 휴대폰 문자 인증 */
    @PostMapping("/find-id")
    public FindIdResponse findId(@Valid @RequestBody FindIdRequest req) {
        return accountService.findId(req);
    }

    /** 비밀번호 재설정: 아이디 + 이름 + 생년월일 + 성별코드 + 휴대폰 문자 인증 후 새 비밀번호 저장 */
    @PostMapping("/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        accountService.resetPassword(req);
    }

    @GetMapping("/me")
    public MeResponse me() {
        return MeResponse.from(CurrentUser.get());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
    }

    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void changePassword(@Valid @RequestBody PasswordChangeRequest req) {
        AppUser user = appUserRepository.findById(CurrentUser.get().getId())
                .orElseThrow(() -> BusinessException.notFound("계정"));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPassword())) {
            throw BusinessException.badRequest("현재 비밀번호가 올바르지 않습니다.");
        }
        user.changePassword(passwordEncoder.encode(req.newPassword()));
    }
}
