package com.grievancehub.dto.complaint;

import com.grievancehub.model.enums.ComplaintStatus;
import com.grievancehub.model.enums.Severity;
import com.grievancehub.model.enums.Urgency;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class ComplaintResponse {

    private String id;
    private String title;
    private String description;
    private String category;
    private String subCategory;
    private ComplaintStatus status;
    private Severity severity;
    private Urgency urgency;
    private String affectedArea;
    private Instant timeOfOccurrence;
    private String frequency;
    private String address;
    private Double latitude;
    private Double longitude;
    private String area;
    private String city;
    private String state;
    private Integer escalationLevel;
    private Instant createdAt;
    private Instant resolvedAt;

    // Officer assignment
    private UUID assignedOfficerId;
    private String assignedOfficerName;
    private Instant escalationDeadline;
    private String currentWorkProgress;

    // Citizen summary
    private UUID citizenId;
    private String citizenName;

    // Aggregates (populated on detail view)
    private Long voteCount;
}
