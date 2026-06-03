package com.anouar.elearning.analytics.repository;

import com.anouar.elearning.analytics.entity.XpTransaction;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface XpTransactionRepository extends JpaRepository<XpTransaction, Long> {
    List<XpTransaction> findByLearnerIdOrderByCreatedAtDesc(String learnerId);
    List<XpTransaction> findByLearnerIdAndCreatedAtAfterOrderByCreatedAtAsc(String learnerId, LocalDateTime after);
    @Query("SELECT COALESCE(SUM(x.amount), 0) FROM XpTransaction x WHERE x.learnerId = ?1")
    long totalXpByLearnerId(String learnerId);
}
