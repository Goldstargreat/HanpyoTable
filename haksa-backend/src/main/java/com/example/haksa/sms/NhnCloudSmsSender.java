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

import java.nio.charset.StandardCharsets;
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
    private static final MediaType JSON_UTF8 = new MediaType("application", "json", StandardCharsets.UTF_8);

    // ----- NHN Cloud API 요청·응답 모양 -----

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
        String maskedPhone = PersonalInfo.maskPhone(phoneDigits);
        SendResponse response = callApi(phoneDigits, message, maskedPhone);

        // 1) 요청 전체가 성공했는지
        Header header = (response == null) ? null : response.header();
        if (header == null || !Boolean.TRUE.equals(header.isSuccessful())) {
            log.error("NHN Cloud 문자 발송 거부 ({}): code={}, message={}", maskedPhone,
                    header == null ? null : header.resultCode(), header == null ? null : header.resultMessage());
            throw failed();
        }

        // 2) 수신자별 결과 (resultCode 0 = 성공)
        Data data = dataOf(response);
        List<SendResult> results = (data == null) ? null : data.sendResultList();
        if (results != null) {
            for (SendResult result : results) {
                if (result.resultCode() != null && result.resultCode() != 0) {
                    log.error("NHN Cloud 수신자 발송 실패 ({}): code={}, message={}",
                            maskedPhone, result.resultCode(), result.resultMessage());
                    throw failed();
                }
            }
        }

        log.info("NHN Cloud 인증 문자 발송 요청 완료 ({}), requestId={}", maskedPhone,
                data == null ? null : data.requestId());
    }

    /** NHN Cloud 인증용 문자 API 를 호출한다. 통신 오류면 예외 */
    private SendResponse callApi(String phoneDigits, String message, String maskedPhone) {
        SendRequest request = new SendRequest(message, sendNo, List.of(new Recipient(phoneDigits)));
        try {
            return client.post()
                    .uri("/sms/v3.0/appKeys/{appKey}/sender/auth/sms", appKey)
                    .contentType(JSON_UTF8)
                    .body(request)
                    .retrieve()
                    .body(SendResponse.class);
        } catch (RestClientException e) {
            log.error("NHN Cloud 문자 발송 호출 실패 ({}): {}", maskedPhone, e.getMessage());
            throw failed();
        }
    }

    /** response.body.data (중간에 null 이 있으면 null) */
    private static Data dataOf(SendResponse response) {
        if (response.body() == null) {
            return null;
        }
        return response.body().data();
    }

    private static BusinessException failed() {
        return new BusinessException(HttpStatus.BAD_GATEWAY, "문자 발송에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    }
}
