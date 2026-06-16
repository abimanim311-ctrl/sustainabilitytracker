package com.sustainability.tracker.repository;

import com.sustainability.tracker.model.Commitment;
import com.sustainability.tracker.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CommitmentRepository extends JpaRepository<Commitment, Long> {
    List<Commitment> findByUser(User user);
    void deleteByUser(User user);
}
