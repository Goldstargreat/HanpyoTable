package com.example.haksa.domain;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;

import java.sql.Types;
import java.time.LocalDateTime;

/** 휴대폰 문자 인증 1건 */
@Entity
@Table(name = "phone_verification", indexes = {
        @Index(name = "ix_pv_phone_created", columnList = "phone, created_at"),
        @Index(name = "ix_pv_ip_created", columnList = "request_ip, created_at")})
public class PhoneVerification {

    public enum Purpose { SIGNUP, FIND_ID, RESET_PW }

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "phone_verification_seq")
    @SequenceGenerator(name = "phone_verification_seq", sequenceName = "PHONE_VERIFICATION_SEQ", allocationSize = 1)
    private Long id;

    /** 화면에 내려주는 요청 ID (추측할 수 없도록 UUID) */
    @Column(name = "request_key", nullable = false, unique = true, length = 36)
    private String requestKey;

    @Column(nullable = false, length = 11)
    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Purpose purpose;

    /** 인증번호 HMAC (원문 저장 안 함) */
    @Column(name = "code_hash", nullable = false, length = 64)
    private String codeHash;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    /** 틀린 인증번호 입력 횟수 */
    @Column(nullable = false)
    private int attempts;

    /** Oracle 11g 에는 BOOLEAN 이 없어 NUMBER(1) 로 저장 */
    @JdbcTypeCode(Types.INTEGER)
    @Column(nullable = false, columnDefinition = "NUMBER(1)")
    private boolean verified;

    /** 인증 완료 후 가입·찾기 요청에 쓰는 1회용 토큰 */
    @Column(name = "verification_token", unique = true, length = 36)
    private String verificationToken;

    @Column(name = "token_expires_at")
    private LocalDateTime tokenExpiresAt;

    @JdbcTypeCode(Types.INTEGER)
    @Column(name = "token_used", nullable = false, columnDefinition = "NUMBER(1)")
    private boolean tokenUsed;

    @Column(name = "request_ip", length = 45)
    private String requestIp;

    protected PhoneVerification() {
    }

    public PhoneVerification(String requestKey, String phone, Purpose purpose, String codeHash,
                             LocalDateTime createdAt, LocalDateTime expiresAt, String requestIp) {
        this.requestKey = requestKey;
        this.phone = phone;
        this.purpose = purpose;
        this.codeHash = codeHash;
        this.createdAt = createdAt;
        this.expiresAt = expiresAt;
        this.requestIp = requestIp;
    }

    /** 틀린 횟수를 1 늘리고, 늘어난 횟수를 돌려준다. */
    public int recordFailedAttempt() {
        return ++attempts;
    }

    public void markVerified(String token, LocalDateTime tokenExpiresAt) {
        this.verified = true;
        this.verificationToken = token;
        this.tokenExpiresAt = tokenExpiresAt;
    }

    public void markTokenUsed() {
        this.tokenUsed = true;
    }

    public Long getId() { return id; }
    public String getRequestKey() { return requestKey; }
    public String getPhone() { return phone; }
    public Purpose getPurpose() { return purpose; }
    public String getCodeHash() { return codeHash; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public int getAttempts() { return attempts; }
    public boolean isVerified() { return verified; }
    public String getVerificationToken() { return verificationToken; }
    public LocalDateTime getTokenExpiresAt() { return tokenExpiresAt; }
    public boolean isTokenUsed() { return tokenUsed; }
}
