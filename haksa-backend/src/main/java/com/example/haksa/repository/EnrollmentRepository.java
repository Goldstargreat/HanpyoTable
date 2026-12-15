package com.example.haksa.repository;

import com.example.haksa.domain.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    long countByCourseId(Long courseId);

    boolean existsByStudentIdAndCourseId(Long studentId, Long courseId);

    @Query("select coalesce(sum(e.course.credits), 0) from Enrollment e where e.student.id = :studentId")
    int sumCreditsByStudentId(Long studentId);

    @Query("select e from Enrollment e join fetch e.student join fetch e.course")
    List<Enrollment> findAllWithStudentAndCourse();

    @Query("select e from Enrollment e join fetch e.course where e.student.id = :studentId")
    List<Enrollment> findByStudentIdWithCourse(Long studentId);

    /** 과목별 수강인원 [courseId, count] */
    @Query("select e.course.id, count(e) from Enrollment e group by e.course.id")
    List<Object[]> countGroupByCourse();

    @Modifying
    @Query("delete from Enrollment e where e.student.id = :studentId")
    void deleteByStudentId(Long studentId);

    @Modifying
    @Query("delete from Enrollment e where e.course.id = :courseId")
    void deleteByCourseId(Long courseId);
}
