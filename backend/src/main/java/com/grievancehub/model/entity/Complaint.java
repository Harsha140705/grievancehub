package com.grievancehub.model.entity;

import com.grievancehub.model.converter.ComplaintStatusConverter;
import com.grievancehub.model.enums.ComplaintStatus;
import com.grievancehub.model.enums.Severity;
import com.grievancehub.model.enums.Urgency;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "complaints")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Complaint {

    @Id
    @Column(length = 50)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "citizen_id", nullable = false)
    private User citizen;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 50)
    private String category;

    @Column(name = "sub_category", nullable = false, length = 100)
    private String subCategory;

    @Convert(converter = ComplaintStatusConverter.class)
    @Column(nullable = false, length = 30)
    private ComplaintStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Severity severity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Urgency urgency;

    @Column(name = "affected_area", nullable = false, length = 100)
    private String affectedArea;

    @Column(name = "time_of_occurrence", nullable = false)
    private Instant timeOfOccurrence;

    @Column(nullable = false, length = 30)
    private String frequency;

    @Column(nullable = false)
    private String address;

    @Column(nullable = false)
    private Double latitude;

    @Column(nullable = false)
    private Double longitude;

    @Column(length = 100)
    private String area;

    @Column(length = 100)
    private String city;

    @Column(length = 100)
    private String state;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_officer_id")
    private User assignedOfficer;

    @Column(name = "escalation_level", nullable = false)
    @Builder.Default
    private Integer escalationLevel = 1;

    @Column(name = "escalation_deadline")
    private Instant escalationDeadline;

    @Column(name = "current_work_progress", columnDefinition = "TEXT")
    private String currentWorkProgress;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @OneToMany(mappedBy = "complaint")
    @Builder.Default
    private List<ComplaintMedia> media = new ArrayList<>();

    @OneToMany(mappedBy = "complaint")
    @Builder.Default
    private List<EscalationHistory> escalationHistory = new ArrayList<>();

    @OneToMany(mappedBy = "complaint")
    @Builder.Default
    private List<ComplaintVote> votes = new ArrayList<>();

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
        if (status == null) {
            status = ComplaintStatus.submitted;
        }
        if (escalationLevel == null) {
            escalationLevel = 1;
        }
    }
}
