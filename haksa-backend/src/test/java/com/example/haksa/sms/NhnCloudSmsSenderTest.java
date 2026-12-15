package com.example.haksa.sms;

import com.example.haksa.exception.BusinessException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

/** 실제 NHN Cloud 를 부르지 않고 요청 형식·응답 처리만 확인 */
class NhnCloudSmsSenderTest {

    private static final String URL = "https://sms.example.test/sms/v3.0/appKeys/test-app/sender/auth/sms";

    private NhnCloudSmsSender sender(RestClient.Builder b) {
        return new NhnCloudSmsSender(b, "https://sms.example.test", "test-app", "test-secret", "02-000-0000");
    }

    @Test
    void sendsAuthSms() {
        RestClient.Builder b = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(b).build();
        server.expect(requestTo(URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("X-Secret-Key", "test-secret"))
                .andExpect(jsonPath("$.sendNo").value("020000000"))
                .andExpect(jsonPath("$.recipientList[0].recipientNo").value("01012345678"))
                .andExpect(jsonPath("$.body").value("[한표] 인증번호 [123456]"))
                .andRespond(withSuccess("""
                        {"header":{"isSuccessful":true,"resultCode":0,"resultMessage":"SUCCESS"},
                         "body":{"data":{"requestId":"r1","statusCode":"2",
                           "sendResultList":[{"recipientNo":"01012345678","resultCode":0,"resultMessage":"SUCCESS"}]}}}
                        """, MediaType.APPLICATION_JSON));
        sender(b).send("01012345678", "[한표] 인증번호 [123456]");
        server.verify();
    }

    @Test
    void failsWhenNotSuccessful() {
        RestClient.Builder b = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(b).build();
        server.expect(requestTo(URL)).andRespond(withSuccess("""
                {"header":{"isSuccessful":false,"resultCode":-1000,"resultMessage":"Invalid appKey"},"body":null}
                """, MediaType.APPLICATION_JSON));
        var e = assertThrows(BusinessException.class, () -> sender(b).send("01012345678", "인증번호"));
        assertEquals(HttpStatus.BAD_GATEWAY, e.getStatus());
    }

    @Test
    void failsOnHttpError() {
        RestClient.Builder b = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(b).build();
        server.expect(requestTo(URL)).andRespond(withStatus(HttpStatus.INTERNAL_SERVER_ERROR));
        assertThrows(BusinessException.class, () -> sender(b).send("01012345678", "인증번호"));
    }

    @Test
    void requiresKeys() {
        assertThrows(IllegalStateException.class,
                () -> new NhnCloudSmsSender(RestClient.builder(), "https://x", "", "", ""));
    }
}
