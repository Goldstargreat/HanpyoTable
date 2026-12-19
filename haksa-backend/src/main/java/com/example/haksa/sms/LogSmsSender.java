package com.example.haksa.sms;

import com.example.haksa.security.PersonalInfo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.LocalDateTime;

/**
 * 개발용: 문자를 실제로 보내지 않고 서버 로그에 남긴다 (haksa.sms.provider=log).
 * haksa.sms.dev-outbox 를 지정하면 그 파일에도 한 줄씩 추가한다 (시연·자동 테스트용).
 * 운영 환경에서는 절대 쓰지 말 것.
 */
@Component
@ConditionalOnProperty(name = "haksa.sms.provider", havingValue = "log", matchIfMissing = true)
public class LogSmsSender implements SmsSender {

    private static final Logger log = LoggerFactory.getLogger(LogSmsSender.class);

    private final String outbox;

    public LogSmsSender(@Value("${haksa.sms.dev-outbox:}") String outbox) {
        this.outbox = outbox;
    }

    @Override
    public boolean exposesCodeForDev() {
        return true;
    }

    @Override
    public void send(String phoneDigits, String message) {
        log.warn("[SMS 개발모드 - 실제 발송 안 함] {} ← {}", PersonalInfo.maskPhone(phoneDigits), message);
        if (!outbox.isBlank()) {
            appendToOutbox(phoneDigits, message);
        }
    }

    /** 개발용 문자함 파일에 "시각 TAB 번호 TAB 내용" 한 줄을 추가한다. */
    private void appendToOutbox(String phoneDigits, String message) {
        String line = LocalDateTime.now() + "\t" + phoneDigits + "\t" + message + System.lineSeparator();
        try {
            Files.writeString(Path.of(outbox), line, StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (IOException e) {
            log.warn("개발용 문자함 파일 쓰기 실패: {}", e.getMessage());
        }
    }
}
