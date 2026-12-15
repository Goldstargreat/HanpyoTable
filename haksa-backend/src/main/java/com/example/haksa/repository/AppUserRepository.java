package com.example.haksa.repository;

import com.example.haksa.domain.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {

    Optional<AppUser> findByUsername(String username);

    Optional<AppUser> findByStudentId(Long studentId);

    Optional<AppUser> findByPhone(String phone);

    boolean existsByUsername(String username);

    boolean existsByStudentId(Long studentId);

    boolean existsByPhone(String phone);

    void deleteByStudentId(Long studentId);
}
