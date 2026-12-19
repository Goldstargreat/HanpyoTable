package com.example.haksa.web.dto;

import jakarta.validation.constraints.Size;

/** 승인·거절할 때 관리자가 남기는 말 (비워도 된다) */
public record ApprovalDecisionRequest(
        @Size(max = 200, message = "200자 이하로 입력하세요.") String comment
) {
}
