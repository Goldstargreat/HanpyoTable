package com.example.haksa.domain;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;

import java.sql.Types;
import java.time.LocalDateTime;

/**
 * 수강 신청 승인 요청 1건.
 * 정원이 마감됐거나 최대 학점을 넘어서 바로 신청할 수 없는 과목을,
 * 학생이 사유를 적어 요청하고 관리자가 승인·거절한다. 승인되면 수강 신청(Enrollment)이 만들어진다.
 */
@Entity
@Table(name = "approval_request")
public class ApprovalRequest {

    public enum Status { PENDING, APPROVED, REJECTED }

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "approval_request_seq")
    @SequenceGenerator(name = "approval_request_seq", sequenceName = "APPROVAL_REQUEST_SEQ", allocationSize = 1)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id")
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id")
    private Course course;

    /** 요청할 때 정원이 마감되어 있었는지 (Oracle 11g 에는 BOOLEAN 이 없어 NUMBER(1) 로 저장) */
    @JdbcTypeCode(Types.INTEGER)
    @Column(name = "over_capacity", nullable = false, columnDefinition = "NUMBER(1)")
    private boolean overCapacity;

    /** 요청할 때 최대 학점을 넘었는지 */
    @JdbcTypeCode(Types.INTEGER)
    @Column(name = "over_credits", nullable = false, columnDefinition = "NUMBER(1)")
    private boolean overCredits;

    /** 학생이 적은 요청 사유 */
    @Column(nullable = false, length = 200)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Status status;

    /** 관리자가 남긴 말 (거절 사유 등) */
    @Column(name = "admin_comment", length = 200)
    private String adminComment;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    /** 승인·거절한 시각 */
    @Column(name = "decided_at")
    private LocalDateTime decidedAt;

    protected ApprovalRequest() {
    }

    public ApprovalRequest(Student student, Course course, boolean overCapacity, boolean overCredits,
                           String reason, LocalDateTime createdAt) {
        this.student = student;
        this.course = course;
        this.overCapacity = overCapacity;
        this.overCredits = overCredits;
        this.reason = reason;
        this.status = Status.PENDING;
        this.createdAt = createdAt;
    }

    public boolean isPending() {
        return status == Status.PENDING;
    }

    public void approve(String comment, LocalDateTime now) {
        this.status = Status.APPROVED;
        this.adminComment = comment;
        this.decidedAt = now;
    }

    public void reject(String comment, LocalDateTime now) {
        this.status = Status.REJECTED;
        this.adminComment = comment;
        this.decidedAt = now;
    }

    public Long getId() { return id; }
    public Student getStudent() { return student; }
    public Course getCourse() { return course; }
    public boolean isOverCapacity() { return overCapacity; }
    public boolean isOverCredits() { return overCredits; }
    public String getReason() { return reason; }
    public Status getStatus() { return status; }
    public String getAdminComment() { return adminComment; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getDecidedAt() { return decidedAt; }
}
