package com.grievancehub.repository;

import com.grievancehub.model.entity.ComplaintVote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface ComplaintVoteRepository extends JpaRepository<ComplaintVote, UUID> {

    long countByComplaintId(String complaintId);

    boolean existsByComplaintIdAndCitizenId(String complaintId, UUID citizenId);

    Optional<ComplaintVote> findByComplaintIdAndCitizenId(String complaintId, UUID citizenId);
}
