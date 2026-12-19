package com.example.haksa.web;

import com.example.haksa.exception.BusinessException;
import com.example.haksa.security.CurrentUser;
import com.example.haksa.security.LoginUser;
import com.example.haksa.service.AccountService;
import com.example.haksa.service.PhoneVerificationService;
import com.example.haksa.web.dto.FindIdRequest;
import com.example.haksa.web.dto.FindIdResponse;
import com.example.haksa.web.dto.LoginRequest;
import com.example.haksa.web.dto.MeResponse;
import com.example.haksa.web.dto.PasswordChangeRequest;
import com.example.haksa.web.dto.ResetPasswordRequest;
import com.example.haksa.web.dto.SignupRequest;
import com.example.haksa.web.dto.SmsSendRequest;
import com.example.haksa.web.dto.SmsVerifyRequest;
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
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** 로그인·로그아웃, 회원가입, 문자 인증, 아이디·비밀번호 찾기 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final AccountService accountService;
    private final PhoneVerificationService phoneVerificationService;

    public AuthController(AuthenticationManager authenticationManager,
                          SecurityContextRepository securityContextRepository,
                          AccountService accountService,
                          PhoneVerificationService phoneVerificationService) {
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.accountService = accountService;
        this.phoneVerificationService = phoneVerificationService;
    }

    // ===== 로그인 / 로그아웃 =====

    @PostMapping("/login")
    public MeResponse login(@Valid @RequestBody LoginRequest loginRequest,
                            HttpServletRequest request, HttpServletResponse response) {
        String username = loginRequest.username().trim();
        accountService.checkNotLocked(username);

        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(username, loginRequest.password()));
        } catch (AuthenticationException e) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, accountService.recordLoginFailure(username));
        }
        accountService.clearLoginFailures(username);

        saveToNewSession(authentication, request, response);
        return accountService.toMeResponse((LoginUser) authentication.getPrincipal());
    }

    /**
     * 로그인 정보를 새 세션에 저장한다.
     * 세션 고정 공격을 막기 위해 기존 세션은 버리고 새로 만든다.
     */
    private void saveToNewSession(Authentication authentication,
                                  HttpServletRequest request, HttpServletResponse response) {
        HttpSession oldSession = request.getSession(false);
        if (oldSession != null) {
            oldSession.invalidate();
        }
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);
    }

    @GetMapping("/me")
    public MeResponse me() {
        return accountService.toMeResponse(CurrentUser.get());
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

    // ===== 회원가입 =====

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public void signup(@Valid @RequestBody SignupRequest signupRequest) {
        accountService.signup(signupRequest);
    }

    /** 아이디 중복 확인 */
    @GetMapping("/check-username")
    public Map<String, Boolean> checkUsername(@RequestParam String username) {
        return Map.of("available", accountService.isUsernameAvailable(username.trim()));
    }

    // ===== 휴대폰 문자 인증 =====

    /** 인증번호 발송 */
    @PostMapping("/sms/send")
    public PhoneVerificationService.SendResult sendSms(@Valid @RequestBody SmsSendRequest smsRequest,
                                                       HttpServletRequest request) {
        return phoneVerificationService.send(smsRequest.phone(), smsRequest.purpose(), request.getRemoteAddr());
    }

    /** 인증번호 확인 → 1회용 인증 토큰 */
    @PostMapping("/sms/verify")
    public Map<String, String> verifySms(@Valid @RequestBody SmsVerifyRequest verifyRequest) {
        String token = phoneVerificationService.verify(verifyRequest.requestId(), verifyRequest.code());
        return Map.of("verificationToken", token);
    }

    // ===== 아이디·비밀번호 찾기 / 비밀번호 변경 =====

    /** 아이디 찾기: 이름 + 생년월일 + 성별코드 + 휴대폰 문자 인증 */
    @PostMapping("/find-id")
    public FindIdResponse findId(@Valid @RequestBody FindIdRequest findIdRequest) {
        return accountService.findId(findIdRequest);
    }

    /** 비밀번호 재설정: 아이디 + 이름 + 생년월일 + 성별코드 + 휴대폰 문자 인증 후 새 비밀번호 저장 */
    @PostMapping("/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@Valid @RequestBody ResetPasswordRequest resetRequest) {
        accountService.resetPassword(resetRequest);
    }

    /** 로그인한 사용자의 비밀번호 변경 */
    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@Valid @RequestBody PasswordChangeRequest passwordRequest) {
        accountService.changePassword(CurrentUser.get().getId(),
                passwordRequest.currentPassword(), passwordRequest.newPassword());
    }
}
