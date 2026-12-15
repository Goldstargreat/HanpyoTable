package com.example.haksa.repository;

import com.example.haksa.domain.Student;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentRepository extends JpaRepository<Student, Long> {

    boolean existsByStudentNo(String studentNo);

    java.util.Optional<Student> findByStudentNo(String studentNo);

    boolean existsByStudentNoAndIdNot(String studentNo, Long id);
}
