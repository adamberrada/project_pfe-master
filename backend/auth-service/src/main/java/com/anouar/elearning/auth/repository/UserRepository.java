package com.anouar.elearning.auth.repository;

import com.anouar.elearning.auth.entity.ERole;
import com.anouar.elearning.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, String> {
    Optional<User> findByEmail(String email);
    List<User> findByRole(ERole role);
    long countByRole(ERole role);
    long countByCreatedAtAfter(LocalDateTime since);
    long countByCreatedAtBetween(LocalDateTime start, LocalDateTime end);
}
