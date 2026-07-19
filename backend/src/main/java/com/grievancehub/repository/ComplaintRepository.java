package com.grievancehub.repository;

import com.grievancehub.model.entity.Complaint;
import com.grievancehub.model.enums.ComplaintStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, String> {

    Page<Complaint> findByCategoryIgnoreCase(String category, Pageable pageable);

    Page<Complaint> findByStatus(ComplaintStatus status, Pageable pageable);

    Page<Complaint> findByCategoryIgnoreCaseAndStatus(String category, ComplaintStatus status, Pageable pageable);

    List<Complaint> findByAssignedOfficerId(UUID officerId);

    @Query("""
            SELECT c FROM Complaint c
            WHERE (:category IS NULL OR LOWER(c.category) = LOWER(:category))
              AND (:status IS NULL OR c.status = :status)
              AND (:query IS NULL OR :query = '' OR
                   LOWER(c.title) LIKE LOWER(CONCAT('%', :query, '%')) OR
                   LOWER(c.description) LIKE LOWER(CONCAT('%', :query, '%')))
            """)
    Page<Complaint> search(
            @Param("category") String category,
            @Param("status") ComplaintStatus status,
            @Param("query") String query,
            Pageable pageable
    );

    @Query("""
            SELECT c FROM Complaint c
            WHERE c.category = 'food'
              AND c.status IN :statuses
              AND c.escalationDeadline IS NOT NULL
              AND c.escalationDeadline < :now
            """)
    List<Complaint> findOverdueFoodComplaints(
            @Param("statuses") List<ComplaintStatus> statuses,
            @Param("now") Instant now
    );

    @Query("""
            SELECT c FROM Complaint c
            WHERE LOWER(c.category) = LOWER(:category)
              AND c.status NOT IN :excludedStatuses
              AND c.latitude BETWEEN :minLat AND :maxLat
              AND c.longitude BETWEEN :minLng AND :maxLng
            """)
    List<Complaint> findNearbyOpenComplaints(
            @Param("category") String category,
            @Param("excludedStatuses") List<ComplaintStatus> excludedStatuses,
            @Param("minLat") double minLat,
            @Param("maxLat") double maxLat,
            @Param("minLng") double minLng,
            @Param("maxLng") double maxLng
    );
}
