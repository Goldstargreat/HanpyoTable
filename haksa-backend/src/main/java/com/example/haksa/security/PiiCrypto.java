package com.example.haksa.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;

/** 문자 인증번호를 원문 대신 HMAC-SHA256 으로 저장·비교한다. */
@Component
public class PiiCrypto {

    private static final String ALGORITHM = "HmacSHA256";

    private final SecretKeySpec hashKey;

    public PiiCrypto(@Value("${haksa.pii.hash-key}") String hashKeyBase64) {
        byte[] keyBytes = Base64.getDecoder().decode(hashKeyBase64);
        if (keyBytes.length != 32) {
            throw new IllegalStateException("haksa.pii.hash-key 는 Base64 로 인코딩한 32바이트여야 합니다.");
        }
        this.hashKey = new SecretKeySpec(keyBytes, ALGORITHM);
    }

    public String hash(String plain) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(hashKey);
            return HexFormat.of().formatHex(mac.doFinal(plain.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("해시 실패", e);
        }
    }

    /** plain 의 해시가 expectedHash 와 같은지. (비교 시간이 항상 같아서 시간차 공격을 막는다) */
    public boolean matches(String plain, String expectedHash) {
        return MessageDigest.isEqual(hash(plain).getBytes(StandardCharsets.US_ASCII),
                expectedHash.getBytes(StandardCharsets.US_ASCII));
    }
}
