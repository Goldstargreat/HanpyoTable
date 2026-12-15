package com.example.haksa.repository;

import com.example.haksa.domain.PhoneVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.Optional;

public interface PhoneVerificationRepository extends JpaRepository<PhoneVerification, Long> {

    Optional<PhoneVerification> findByRequestKey(String requestKey);

    Optional<PhoneVerification> findByVerificationToken(String token);

    Optional<PhoneVerification> findTopByPhoneOrderByCreatedAtDesc(String phone);

    long countByPhoneAndCreatedAtAfter(String phone, LocalDateTime after);

    long countByRequestIpAndCreatedAtAfter(String requestIp, LocalDateTime after);

    @Modifying
    @Query("delete from PhoneVerification v where v.createdAt < :before")
    int deleteOlderThan(LocalDateTime before);
}
