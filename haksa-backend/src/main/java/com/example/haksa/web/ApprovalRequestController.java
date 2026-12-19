package com.example.haksa.web;

import com.example.haksa.service.ApprovalRequestService;
import com.example.haksa.web.dto.ApprovalCreateRequest;
import com.example.haksa.web.dto.ApprovalDecisionRequest;
import com.example.haksa.web.dto.ApprovalResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** 수강 신청 승인 요청 (정원 마감·학점 초과 예외) */
@RestController
@RequestMapping("/api/approval-requests")
public class ApprovalRequestController {

    private final ApprovalRequestService approvalRequestService;

    public ApprovalRequestController(ApprovalRequestService approvalRequestService) {
        this.approvalRequestService = approvalRequestService;
    }

    @GetMapping
    public List<ApprovalResponse> list() {
        return approvalRequestService.findAll();
    }

    /** 학생: 승인 요청 보내기 */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApprovalResponse create(@Valid @RequestBody ApprovalCreateRequest request) {
        return approvalRequestService.create(request);
    }

    /** 학생: 대기 중인 요청 취소 */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long id) {
        approvalRequestService.cancel(id);
    }

    /** 관리자: 승인 → 수강 신청이 만들어진다 */
    @PatchMapping("/{id}/approve")
    public ApprovalResponse approve(@PathVariable Long id, @Valid @RequestBody ApprovalDecisionRequest decision) {
        return approvalRequestService.approve(id, decision.comment());
    }

    /** 관리자: 거절 */
    @PatchMapping("/{id}/reject")
    public ApprovalResponse reject(@PathVariable Long id, @Valid @RequestBody ApprovalDecisionRequest decision) {
        return approvalRequestService.reject(id, decision.comment());
    }
}
