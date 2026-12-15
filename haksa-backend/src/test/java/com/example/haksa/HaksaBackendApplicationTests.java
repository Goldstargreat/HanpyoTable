package com.example.haksa;

import com.example.haksa.domain.PhoneVerification.Purpose;
import com.example.haksa.exception.BusinessException;
import com.example.haksa.service.PhoneVerificationService;
import com.example.haksa.sms.SmsSender;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpStatus;

import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:testdb",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "haksa.admin.username=admin",
        "haksa.admin.password=test-only"})
class HaksaBackendApplicationTests {

    /** 발송된 마지막 문자를 잡아두는 테스트용 발송기 */
    @TestConfiguration
    static class CapturingSms {
        static final AtomicReference<String> last = new AtomicReference<>();

        @Bean
        @Primary
        SmsSender capturingSmsSender() {
            return (phone, message) -> last.set(message);
        }
    }

    @Autowired
    PhoneVerificationService verification;

    private static String lastCode() {
        Matcher m = Pattern.compile("\\[(\\d{6})]").matcher(CapturingSms.last.get());
        assertTrue(m.find());
        return m.group(1);
    }

    @Test
    void contextLoads() {
    }

    @Test
    void correctCodeGivesOneTimeToken() {
        var sent = verification.send("010-1111-2222", Purpose.SIGNUP, "1.1.1.1");
        assertNull(sent.devCode()); // 실제 발송기(개발용 아님)는 인증번호를 응답에 싣지 않음
        String token = verification.verify(sent.requestId(), lastCode());
        assertNotNull(verification.check(token, "01011112222", Purpose.SIGNUP));
        // 다른 용도·다른 번호로는 쓸 수 없음
        assertThrows(BusinessException.class, () -> verification.check(token, "01011112222", Purpose.RESET_PW));
        assertThrows(BusinessException.class, () -> verification.check(token, "01099998888", Purpose.SIGNUP));
        verification.consume(token);
        assertThrows(BusinessException.class, () -> verification.check(token, "01011112222", Purpose.SIGNUP));
    }

    @Test
    void wrongCodeFiveTimesBlocksThatCode() {
        var sent = verification.send("010-3333-4444", Purpose.SIGNUP, "2.2.2.2");
        String code = lastCode();
        String wrong = code.equals("000000") ? "111111" : "000000";
        for (int i = 1; i <= 4; i++) {
            var e = assertThrows(BusinessException.class, () -> verification.verify(sent.requestId(), wrong));
            assertTrue(e.getMessage().contains("남은 횟수 " + (5 - i)));
        }
        var fifth = assertThrows(BusinessException.class, () -> verification.verify(sent.requestId(), wrong));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, fifth.getStatus());
        // 5회 틀린 뒤에는 맞는 번호를 넣어도 막힘
        assertThrows(BusinessException.class, () -> verification.verify(sent.requestId(), code));
    }

    @Test
    void resendCooldown() {
        verification.send("010-5555-6666", Purpose.SIGNUP, "3.3.3.3");
        var e = assertThrows(BusinessException.class, () -> verification.send("010-5555-6666", Purpose.SIGNUP, "3.3.3.3"));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, e.getStatus());
        assertTrue(e.getMessage().contains("초 후에"));
    }
}
