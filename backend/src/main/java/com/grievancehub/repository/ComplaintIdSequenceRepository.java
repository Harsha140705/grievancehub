package com.grievancehub.repository;

import com.grievancehub.model.entity.ComplaintIdSequence;
import com.grievancehub.model.entity.ComplaintIdSequenceKey;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ComplaintIdSequenceRepository extends JpaRepository<ComplaintIdSequence, ComplaintIdSequenceKey> {
}
