package com.anouar.elearning.analytics.repository;

import com.anouar.elearning.analytics.entity.Achievement;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AchievementRepository extends JpaRepository<Achievement, Long> {
    List<Achievement> findByLearnerIdOrderByEarnedAtDesc(String learnerId);
    Optional<Achievement> findByLearnerIdAndCode(String learnerId, String code);
    long countByLearnerId(String learnerId);
}
