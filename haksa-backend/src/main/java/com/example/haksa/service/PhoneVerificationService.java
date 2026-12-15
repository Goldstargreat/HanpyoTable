package com.example.haksa.service;

import com.example.haksa.domain.PhoneVerification;
import com.example.haksa.domain.PhoneVerification.Purpose;
import com.example.haksa.exception.BusinessException;
import com.example.haksa.repository.AppUserRepository;
import com.example.haksa.repository.PhoneVerificationRepository;
import com.example.haksa.security.PersonalInfo;
import com.example.haksa.security.PiiCrypto;
import com.example.haksa.sms.SmsSender;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 휴대폰 문자 인증.
 * 반복 시도 차단:
 *  - 같은 번호 재발송 대기(resend-cooldown), 번호당 하루 발송 한도, IP당 1시간 발송 한도
 *  - 인증번호 유효시간(code-ttl), 틀린 입력 최대 횟수(max-attempts) 초과 시 그 인증번호 폐기
 *  - 인증 완료 토큰은 1회용, 유효시간(token-ttl) 안에 가입·찾기를 마쳐야 함
 */
@Service
public class PhoneVerificationService {

    /** devCode: 개발 모드(문자 미발송)에서만 채워지는 인증번호, 실제 발송 시에는 항상 null */
    public record SendResult(String requestId, long expiresInSeconds, long resendAfterSeconds, String devCode) {
    }

    private static final HttpStatus TOO_MANY = HttpStatus.TOO_MANY_REQUESTS;

    private final PhoneVerificationRepository repository;
    private final AppUserRepository appUserRepository;
    private final PiiCrypto piiCrypto;
    private final SmsSender smsSender;
    private final SecureRandom random = new SecureRandom();

    private final Duration codeTtl;
    private final Duration resendCooldown;
    private final int dailyLimitPerPhone;
    private final int hourlyLimitPerIp;
    private final int maxAttempts;
    private final Duration tokenTtl;

    public PhoneVerificationService(PhoneVerificationRepository repository, AppUserRepository appUserRepository,
                                    PiiCrypto piiCrypto, SmsSender smsSender,
                                    @Value("${haksa.sms.code-ttl-seconds}") long codeTtl,
                                    @Value("${haksa.sms.resend-cooldown-seconds}") long resendCooldown,
                                    @Value("${haksa.sms.daily-limit-per-phone}") int dailyLimitPerPhone,
                                    @Value("${haksa.sms.hourly-limit-per-ip}") int hourlyLimitPerIp,
                                    @Value("${haksa.sms.max-attempts}") int maxAttempts,
                                    @Value("${haksa.sms.token-ttl-seconds}") long tokenTtl) {
        this.repository = repository;
        this.appUserRepository = appUserRepository;
        this.piiCrypto = piiCrypto;
        this.smsSender = smsSender;
        this.codeTtl = Duration.ofSeconds(codeTtl);
        this.resendCooldown = Duration.ofSeconds(resendCooldown);
        this.dailyLimitPerPhone = dailyLimitPerPhone;
        this.hourlyLimitPerIp = hourlyLimitPerIp;
        this.maxAttempts = maxAttempts;
        this.tokenTtl = Duration.ofSeconds(tokenTtl);
    }

    @Transactional
    public SendResult send(String phoneInput, Purpose purpose, String ip) {
        String phone = PersonalInfo.digits(phoneInput);
        if (!PersonalInfo.isValidPhone(phone)) {
            throw BusinessException.badRequest("휴대폰번호가 올바르지 않습니다. (예: 010-1234-5678)");
        }
        LocalDateTime now = LocalDateTime.now();
        repository.deleteOlderThan(now.minusDays(2));

        repository.findTopByPhoneOrderByCreatedAtDesc(phone).ifPresent(last -> {
            long wait = Duration.between(now, last.getCreatedAt().plus(resendCooldown)).toSeconds();
            if (wait > 0) {
                throw new BusinessException(TOO_MANY, wait + "초 후에 다시 요청할 수 있습니다.");
            }
        });
        if (repository.countByPhoneAndCreatedAtAfter(phone, now.minusDays(1)) >= dailyLimitPerPhone) {
            throw new BusinessException(TOO_MANY, "이 번호로 하루에 받을 수 있는 인증번호 횟수(" + dailyLimitPerPhone + "회)를 넘었습니다. 내일 다시 시도하세요.");
        }
        if (ip != null && repository.countByRequestIpAndCreatedAtAfter(ip, now.minusHours(1)) >= hourlyLimitPerIp) {
            throw new BusinessException(TOO_MANY, "인증 요청이 너무 많습니다. 잠시 후 다시 시도하세요.");
        }

        boolean registered = appUserRepository.existsByPhone(phone);
        if (purpose == Purpose.SIGNUP && registered) {
            throw BusinessException.conflict("이미 가입된 휴대폰번호입니다. 아이디 찾기를 이용하세요.");
        }

        String code = String.format("%06d", random.nextInt(1_000_000));
        PhoneVerification v = repository.save(new PhoneVerification(UUID.randomUUID().toString(), phone, purpose,
                piiCrypto.hash(code), now, now.plus(codeTtl), ip));

        // 찾기 용도인데 가입되지 않은 번호면 문자는 보내지 않지만, 가입 여부를 알 수 없도록 똑같이 응답한다.
        boolean sent = purpose == Purpose.SIGNUP || registered;
        if (sent) {
            smsSender.send(phone, "[한표] 인증번호 [" + code + "]를 입력해 주세요. (" + codeTtl.toMinutes() + "분 이내)");
        }
        String devCode = sent && smsSender.exposesCodeForDev() ? code : null;
        return new SendResult(v.getRequestKey(), codeTtl.toSeconds(), resendCooldown.toSeconds(), devCode);
    }

    /** 인증번호 확인. 틀린 횟수는 예외가 나도 저장되어야 하므로 롤백하지 않는다. */
    @Transactional(noRollbackFor = BusinessException.class)
    public String verify(String requestId, String code) {
        PhoneVerification v = repository.findByRequestKey(requestId == null ? "" : requestId)
                .orElseThrow(() -> BusinessException.badRequest("인증번호를 다시 요청하세요."));
        LocalDateTime now = LocalDateTime.now();
        if (v.isVerified()) {
            throw BusinessException.badRequest("이미 인증이 완료되었습니다.");
        }
        if (v.getAttempts() >= maxAttempts) {
            throw new BusinessException(TOO_MANY, "인증번호를 " + maxAttempts + "회 틀렸습니다. 인증번호를 다시 요청하세요.");
        }
        if (now.isAfter(v.getExpiresAt())) {
            throw BusinessException.badRequest("인증번호 유효시간이 지났습니다. 다시 요청하세요.");
        }
        String digits = PersonalInfo.digits(code);
        if (digits.length() != 6 || !piiCrypto.matches(digits, v.getCodeHash())) {
            int used = v.recordFailedAttempt();
            int left = maxAttempts - used;
            throw left > 0
                    ? BusinessException.badRequest("인증번호가 올바르지 않습니다. (남은 횟수 " + left + "회)")
                    : new BusinessException(TOO_MANY, "인증번호를 " + maxAttempts + "회 틀렸습니다. 인증번호를 다시 요청하세요.");
        }
        String token = UUID.randomUUID().toString();
        v.markVerified(token, now.plus(tokenTtl));
        return token;
    }

    /** 인증 완료 토큰 확인 (아직 사용 처리 안 함) */
    @Transactional(readOnly = true)
    public PhoneVerification check(String token, String phoneInput, Purpose purpose) {
        String phone = PersonalInfo.digits(phoneInput);
        PhoneVerification v = repository.findByVerificationToken(token == null ? "" : token)
                .filter(PhoneVerification::isVerified)
                .filter(x -> !x.isTokenUsed())
                .filter(x -> x.getPurpose() == purpose && x.getPhone().equals(phone))
                .filter(x -> LocalDateTime.now().isBefore(x.getTokenExpiresAt()))
                .orElseThrow(() -> BusinessException.badRequest("휴대폰 인증이 만료되었거나 올바르지 않습니다. 다시 인증해 주세요."));
        return v;
    }

    /** 토큰 사용 처리 (가입·찾기 성공 시, 같은 트랜잭션에서 호출) */
    @Transactional
    public void consume(String token) {
        repository.findByVerificationToken(token).ifPresent(PhoneVerification::markTokenUsed);
    }
}
