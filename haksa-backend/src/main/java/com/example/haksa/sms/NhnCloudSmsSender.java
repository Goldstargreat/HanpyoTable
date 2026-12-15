package com.example.haksa.sms;

import com.example.haksa.exception.BusinessException;
import com.example.haksa.security.PersonalInfo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;

/**
 * NHN Cloud Notification SMS (API v3.0) 인증용 문자 발송.
 * haksa.sms.provider=nhn 일 때 사용.
 *
 * - 인증용 발송 API(/sender/auth/sms)는 일반 문자보다 우선 처리되며, 본문에 "인증" 등의 단어가 있어야 한다.
 * - sendNo(발신번호)는 NHN Cloud 콘솔에서 사전 등록된 번호여야 한다 (전기통신사업법).
 */
@Component
@ConditionalOnProperty(name = "haksa.sms.provider", havingValue = "nhn")
public class NhnCloudSmsSender implements SmsSender {

    private static final Logger log = LoggerFactory.getLogger(NhnCloudSmsSender.class);

    record Recipient(String recipientNo) {
    }

    record SendRequest(String body, String sendNo, List<Recipient> recipientList) {
    }

    record Header(Boolean isSuccessful, Integer resultCode, String resultMessage) {
    }

    record SendResult(String recipientNo, Integer resultCode, String resultMessage) {
    }

    record Data(String requestId, String statusCode, List<SendResult> sendResultList) {
    }

    record Body(Data data) {
    }

    record SendResponse(Header header, Body body) {
    }

    private final RestClient client;
    private final String appKey;
    private final String sendNo;

    public NhnCloudSmsSender(RestClient.Builder builder,
                             @Value("${haksa.sms.nhn.base-url}") String baseUrl,
                             @Value("${haksa.sms.nhn.app-key:}") String appKey,
                             @Value("${haksa.sms.nhn.secret-key:}") String secretKey,
                             @Value("${haksa.sms.nhn.send-no:}") String sendNo) {
        if (appKey.isBlank() || secretKey.isBlank() || sendNo.isBlank()) {
            throw new IllegalStateException("haksa.sms.provider=nhn 이면 HAKSA_SMS_NHN_APP_KEY, HAKSA_SMS_NHN_SECRET_KEY, HAKSA_SMS_NHN_SEND_NO 를 모두 설정해야 합니다.");
        }
        this.appKey = appKey;
        this.sendNo = PersonalInfo.digits(sendNo);
        this.client = builder.baseUrl(baseUrl)
                .defaultHeader("X-Secret-Key", secretKey)
                .build();
    }

    @Override
    public void send(String phoneDigits, String message) {
        SendResponse res;
        try {
            res = client.post()
                    .uri("/sms/v3.0/appKeys/{appKey}/sender/auth/sms", appKey)
                    .contentType(new MediaType("application", "json", java.nio.charset.StandardCharsets.UTF_8))
                    .body(new SendRequest(message, sendNo, List.of(new Recipient(phoneDigits))))
                    .retrieve()
                    .body(SendResponse.class);
        } catch (RestClientException e) {
            log.error("NHN Cloud 문자 발송 호출 실패 ({}): {}", PersonalInfo.maskPhone(phoneDigits), e.getMessage());
            throw failed();
        }
        Header h = res == null ? null : res.header();
        if (h == null || !Boolean.TRUE.equals(h.isSuccessful())) {
            log.error("NHN Cloud 문자 발송 거부 ({}): code={}, message={}", PersonalInfo.maskPhone(phoneDigits),
                    h == null ? null : h.resultCode(), h == null ? null : h.resultMessage());
            throw failed();
        }
        // 수신자별 결과 (0 = 성공)
        List<SendResult> results = res.body() == null || res.body().data() == null ? List.of() : res.body().data().sendResultList();
        if (results != null) {
            for (SendResult r : results) {
                if (r.resultCode() != null && r.resultCode() != 0) {
                    log.error("NHN Cloud 수신자 발송 실패 ({}): code={}, message={}", PersonalInfo.maskPhone(phoneDigits), r.resultCode(), r.resultMessage());
                    throw failed();
                }
            }
        }
        log.info("NHN Cloud 인증 문자 발송 요청 완료 ({}), requestId={}", PersonalInfo.maskPhone(phoneDigits),
                res.body() == null || res.body().data() == null ? null : res.body().data().requestId());
    }

    private static BusinessException failed() {
        return new BusinessException(HttpStatus.BAD_GATEWAY, "문자 발송에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    }
}
