package com.grievancehub.controller;

import com.grievancehub.dto.complaint.ComplaintDetailResponse;
import com.grievancehub.dto.complaint.ComplaintRequest;
import com.grievancehub.dto.complaint.ComplaintResponse;
import com.grievancehub.model.enums.ComplaintStatus;
import com.grievancehub.security.SecurityUtils;
import com.grievancehub.service.ComplaintService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.grievancehub.model.entity.FoodEscalationOfficer;
import org.springframework.web.bind.annotation.PutMapping;
import java.util.List;
import java.util.UUID;
import java.util.Map;

/**
 * REST controller exposing complaint-related endpoints under {@code /api/v1/complaints}.
 *
 * <p>Access rules:
 * <ul>
 *   <li>GET endpoints — public (no authentication required per SecurityConfig)</li>
 *   <li>POST /complaints — requires {@code ROLE_citizen}</li>
 *   <li>POST /complaints/{id}/vote — requires {@code ROLE_citizen}</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/v1/complaints")
@RequiredArgsConstructor
public class ComplaintController {

    private final ComplaintService complaintService;

    /**
     * Submits a new complaint authored by the currently authenticated citizen.
     *
     * <p>The complaint ID is generated server-side via the PostgreSQL function
     * {@code generate_complaint_id(category, city, year)}.
     *
     * @param request validated complaint payload
     * @return {@code 201 Created} with the persisted {@link ComplaintResponse}
     */
    @PostMapping
    @PreAuthorize("hasRole('citizen')")
    public ResponseEntity<ComplaintResponse> submit(@Valid @RequestBody ComplaintRequest request) {
        ComplaintResponse response = complaintService.submit(request, SecurityUtils.getCurrentUserId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Returns a paginated, optionally filtered list of complaints.
     *
     * <p>All query parameters are optional:
     * <ul>
     *   <li>{@code category} — case-insensitive category filter</li>
     *   <li>{@code status}   — enum value from {@link ComplaintStatus}</li>
     *   <li>{@code query}    — free-text search against title and description</li>
     * </ul>
     * Sorting and pagination are driven by Spring Data's {@link Pageable} resolution
     * from standard {@code page}, {@code size}, and {@code sort} query parameters.
     * Defaults to 20 results per page sorted by {@code createdAt} descending.
     *
     * @param category optional category filter
     * @param status   optional status filter
     * @param query    optional free-text search term
     * @param pageable resolved by Spring from query parameters
     * @return {@code 200 OK} with a {@link Page} of {@link ComplaintResponse}
     */
    @GetMapping
    public ResponseEntity<Page<ComplaintResponse>> list(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) ComplaintStatus status,
            @RequestParam(required = false) String query,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Page<ComplaintResponse> page = complaintService.search(category, status, query, pageable);
        return ResponseEntity.ok(page);
    }

    /**
     * Returns detailed information for a single complaint including its vote count and
     * any attached media.
     *
     * @param id the formatted complaint ID (e.g. {@code FOOD-DELHI-2026-001})
     * @return {@code 200 OK} with a {@link ComplaintDetailResponse}, or {@code 404} if not found
     */
    @GetMapping("/{id}")
    public ResponseEntity<ComplaintDetailResponse> getDetail(@PathVariable String id) {
        ComplaintDetailResponse detail = complaintService.getDetail(id);
        return ResponseEntity.ok(detail);
    }

    /**
     * Records an upvote from the currently authenticated citizen on the specified complaint.
     *
     * <p>Each citizen may upvote a complaint only once. A second attempt returns
     * {@code 409 Conflict} via the global exception handler.
     *
     * @param id the formatted complaint ID
     * @return {@code 200 OK} with a confirmation message
     */
    @PostMapping("/{id}/vote")
    @PreAuthorize("hasRole('citizen')")
    public ResponseEntity<Map<String, String>> vote(@PathVariable String id) {
        complaintService.upvote(id, SecurityUtils.getCurrentUserId());
        return ResponseEntity.ok(Map.of("message", "Upvote recorded successfully"));
    }

    @GetMapping("/officers")
    public ResponseEntity<List<FoodEscalationOfficer>> listEscalationOfficers() {
        return ResponseEntity.ok(complaintService.listEscalationOfficers());
    }

    @GetMapping("/assigned")
    @PreAuthorize("hasRole('officer')")
    public ResponseEntity<List<ComplaintResponse>> getAssigned() {
        return ResponseEntity.ok(complaintService.getAssignedComplaints(SecurityUtils.getCurrentUserId()));
    }

    @PutMapping("/{id}/progress")
    @PreAuthorize("hasRole('officer')")
    public ResponseEntity<ComplaintResponse> updateProgress(
            @PathVariable String id,
            @RequestBody Map<String, String> body
    ) {
        String progress = body.get("currentWorkProgress");
        return ResponseEntity.ok(complaintService.updateProgress(id, SecurityUtils.getCurrentUserId(), progress));
    }

    @PostMapping("/{id}/resolve")
    @PreAuthorize("hasRole('officer')")
    public ResponseEntity<ComplaintResponse> resolve(
            @PathVariable String id
    ) {
        return ResponseEntity.ok(complaintService.resolveComplaint(id, SecurityUtils.getCurrentUserId()));
    }
}
