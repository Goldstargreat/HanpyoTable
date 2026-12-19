package com.example.haksa.repository;

import com.example.haksa.domain.ApprovalRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ApprovalRequestRepository extends JpaRepository<ApprovalRequest, Long> {

    /** 전체 요청 (최근 것부터) */
    @Query("select r from ApprovalRequest r join fetch r.student join fetch r.course order by r.createdAt desc")
    List<ApprovalRequest> findAllWithStudentAndCourse();

    /** 한 학생의 요청 (최근 것부터) */
    @Query("select r from ApprovalRequest r join fetch r.student join fetch r.course"
            + " where r.student.id = :studentId order by r.createdAt desc")
    List<ApprovalRequest> findByStudentIdWithCourse(Long studentId);

    boolean existsByStudentIdAndCourseIdAndStatus(Long studentId, Long courseId, ApprovalRequest.Status status);

    @Modifying
    @Query("delete from ApprovalRequest r where r.student.id = :studentId")
    void deleteByStudentId(Long studentId);

    @Modifying
    @Query("delete from ApprovalRequest r where r.course.id = :courseId")
    void deleteByCourseId(Long courseId);
}
