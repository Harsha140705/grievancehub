package com.grievancehub.model.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "escalation_history")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EscalationHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "complaint_id", nullable = false)
    private Complaint complaint;

    @Column(name = "from_level", nullable = false)
    private Integer fromLevel;

    @Column(name = "to_level", nullable = false)
    private Integer toLevel;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "from_officer_id")
    private User fromOfficer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "to_officer_id")
    private User toOfficer;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String reason;

    @Column(name = "escalated_at", nullable = false, updatable = false)
    private Instant escalatedAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "preserved_work_log", columnDefinition = "jsonb")
    private Map<String, Object> preservedWorkLog;

    @PrePersist
    void onCreate() {
        if (escalatedAt == null) {
            escalatedAt = Instant.now();
        }
    }
}
