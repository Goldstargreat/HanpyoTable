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

    private final SecretKeySpec hashKey;

    public PiiCrypto(@Value("${haksa.pii.hash-key}") String hashKeyBase64) {
        byte[] mac = Base64.getDecoder().decode(hashKeyBase64);
        if (mac.length != 32) {
            throw new IllegalStateException("haksa.pii.hash-key 는 Base64 로 인코딩한 32바이트여야 합니다.");
        }
        this.hashKey = new SecretKeySpec(mac, "HmacSHA256");
    }

    public String hash(String plain) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(hashKey);
            return HexFormat.of().formatHex(mac.doFinal(plain.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("해시 실패", e);
        }
    }

    /** 시간차 공격을 막는 비교 */
    public boolean matches(String plain, String expectedHash) {
        return MessageDigest.isEqual(hash(plain).getBytes(StandardCharsets.US_ASCII),
                expectedHash.getBytes(StandardCharsets.US_ASCII));
    }
}
