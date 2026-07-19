package com.grievancehub.service;

import com.grievancehub.dto.complaint.ComplaintDetailResponse;
import com.grievancehub.dto.complaint.ComplaintRequest;
import com.grievancehub.dto.complaint.ComplaintResponse;
import com.grievancehub.dto.complaint.MediaResponse;
import com.grievancehub.exception.ConflictException;
import com.grievancehub.exception.ResourceNotFoundException;
import com.grievancehub.model.entity.Complaint;
import com.grievancehub.model.entity.ComplaintMedia;
import com.grievancehub.model.entity.ComplaintVote;
import com.grievancehub.model.entity.User;
import com.grievancehub.model.enums.ComplaintStatus;
import com.grievancehub.repository.ComplaintMediaRepository;
import com.grievancehub.repository.ComplaintRepository;
import com.grievancehub.repository.ComplaintVoteRepository;
import com.grievancehub.repository.UserRepository;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.grievancehub.config.EscalationProperties;
import com.grievancehub.model.entity.FoodEscalationOfficer;
import com.grievancehub.repository.FoodEscalationOfficerRepository;
import java.time.Instant;
import java.util.Optional;
import java.time.Year;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final ComplaintVoteRepository complaintVoteRepository;
    private final ComplaintMediaRepository complaintMediaRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;
    private final FoodEscalationOfficerRepository foodEscalationOfficerRepository;
    private final EscalationProperties escalationProperties;

    // -----------------------------------------------------------------------
    // Submit a new complaint
    // -----------------------------------------------------------------------

    /**
     * Creates and persists a new complaint on behalf of the authenticated citizen.
     *
     * <p>Calls the database stored function {@code generate_complaint_id(category, city, year)}
     * to obtain a formatted, collision-free ID (e.g. {@code FOOD-DELHI-2026-001}).
     * Status is initialised to {@link ComplaintStatus#submitted} and escalation level to 1.
     *
     * @param request   validated complaint payload
     * @param citizenId UUID of the authenticated citizen
     * @return the persisted complaint mapped to a {@link ComplaintResponse}
     */
    @Transactional
    public ComplaintResponse submit(ComplaintRequest request, UUID citizenId) {
        User citizen = userRepository.findById(citizenId)
                .orElseThrow(() -> new UsernameNotFoundException("Citizen not found: " + citizenId));

        // Resolve the city used in ID generation (fallback to "UNKNOWN")
        String city = (request.getCity() != null && !request.getCity().isBlank())
                ? request.getCity()
                : "UNKNOWN";
        int year = Year.now().getValue();

        // Call the PostgreSQL stored function atomically
        String complaintId = (String) entityManager
                .createNativeQuery("SELECT generate_complaint_id(:category, :city, :year)")
                .setParameter("category", request.getCategory())
                .setParameter("city", city)
                .setParameter("year", year)
                .getSingleResult();

        User assignedOfficer = null;
        Instant escalationDeadline = null;
        ComplaintStatus initialStatus = ComplaintStatus.submitted;

        if ("food".equalsIgnoreCase(request.getCategory())) {
            Optional<FoodEscalationOfficer> officerOpt = foodEscalationOfficerRepository.findByEscalationLevel(1);
            if (officerOpt.isPresent()) {
                assignedOfficer = userRepository.findById(officerOpt.get().getId()).orElse(null);
                if (assignedOfficer != null) {
                    long deadlineSeconds = escalationProperties.getDeadlineSeconds(1);
                    escalationDeadline = Instant.now().plusSeconds(deadlineSeconds);
                    initialStatus = ComplaintStatus.assigned;
                }
            }
        }

        Complaint complaint = Complaint.builder()
                .id(complaintId)
                .citizen(citizen)
                .title(request.getTitle())
                .description(request.getDescription())
                .category(request.getCategory())
                .subCategory(request.getSubCategory())
                .status(initialStatus)
                .severity(request.getSeverity())
                .urgency(request.getUrgency())
                .affectedArea(request.getAffectedArea())
                .timeOfOccurrence(request.getTimeOfOccurrence())
                .frequency(request.getFrequency())
                .address(request.getAddress())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .area(request.getArea())
                .city(request.getCity())
                .state(request.getState())
                .assignedOfficer(assignedOfficer)
                .escalationDeadline(escalationDeadline)
                .escalationLevel(1)
                .build();

        complaintRepository.save(complaint);
        log.info("Complaint submitted: id={} citizenId={} assignedOfficer={} deadline={}",
                complaintId, citizenId,
                assignedOfficer != null ? assignedOfficer.getName() : "None",
                escalationDeadline);

        return toResponse(complaint, null);
    }

    // -----------------------------------------------------------------------
    // Upvote a complaint
    // -----------------------------------------------------------------------

    /**
     * Records a single upvote for {@code complaintId} from the given citizen.
     *
     * @param complaintId the target complaint's formatted ID
     * @param citizenId   UUID of the authenticated citizen
     * @throws ResourceNotFoundException if the complaint does not exist
     * @throws ConflictException         if the citizen has already voted
     */
    @Transactional
    public void upvote(String complaintId, UUID citizenId) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found: " + complaintId));

        if (complaintVoteRepository.existsByComplaintIdAndCitizenId(complaintId, citizenId)) {
            throw new ConflictException("You have already upvoted this complaint");
        }

        User citizen = userRepository.findById(citizenId)
                .orElseThrow(() -> new UsernameNotFoundException("Citizen not found: " + citizenId));

        ComplaintVote vote = ComplaintVote.builder()
                .complaint(complaint)
                .citizen(citizen)
                .build();

        complaintVoteRepository.save(vote);
        log.info("Vote recorded: complaintId={} citizenId={}", complaintId, citizenId);
    }

    // -----------------------------------------------------------------------
    // Pageable list with filtering
    // -----------------------------------------------------------------------

    /**
     * Returns a paginated, filtered list of complaints.
     *
     * <p>All parameters are optional. When omitted they are treated as "no filter".
     * Full-text search via {@code query} matches against {@code title} and
     * {@code description} using the pre-defined JPQL query in
     * {@link com.grievancehub.repository.ComplaintRepository#search}.
     *
     * @param category optional category filter (case-insensitive)
     * @param status   optional status filter
     * @param query    optional free-text search term
     * @param pageable paging and sorting specification
     * @return page of {@link ComplaintResponse}
     */
    @Transactional(readOnly = true)
    public Page<ComplaintResponse> search(
            String category,
            ComplaintStatus status,
            String query,
            Pageable pageable
    ) {
        // Normalise blank strings to null so the JPQL treats them as "no filter"
        String cat = (category != null && !category.isBlank()) ? category : null;
        String q = (query != null && !query.isBlank()) ? query : null;

        return complaintRepository
                .search(cat, status, q, pageable)
                .map(c -> toResponse(c, null));
    }

    // -----------------------------------------------------------------------
    // Single complaint detail
    // -----------------------------------------------------------------------

    /**
     * Loads a single complaint together with its vote count and media list.
     *
     * @param complaintId the formatted complaint ID
     * @return a {@link ComplaintDetailResponse} envelope
     * @throws ResourceNotFoundException if no complaint with the given ID exists
     */
    @Transactional(readOnly = true)
    public ComplaintDetailResponse getDetail(String complaintId) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found: " + complaintId));

        long voteCount = complaintVoteRepository.countByComplaintId(complaintId);

        List<ComplaintMedia> mediaEntities = complaintMediaRepository.findByComplaintId(complaintId);
        List<MediaResponse> media = mediaEntities.stream()
                .map(this::toMediaResponse)
                .collect(Collectors.toList());

        ComplaintResponse complaintResponse = toResponse(complaint, voteCount);

        return ComplaintDetailResponse.builder()
                .complaint(complaintResponse)
                .voteCount(voteCount)
                .media(media)
                .build();
    }

    // -----------------------------------------------------------------------
    // Mapping helpers
    // -----------------------------------------------------------------------

    private ComplaintResponse toResponse(Complaint c, Long voteCount) {
        return ComplaintResponse.builder()
                .id(c.getId())
                .title(c.getTitle())
                .description(c.getDescription())
                .category(c.getCategory())
                .subCategory(c.getSubCategory())
                .status(c.getStatus())
                .severity(c.getSeverity())
                .urgency(c.getUrgency())
                .affectedArea(c.getAffectedArea())
                .timeOfOccurrence(c.getTimeOfOccurrence())
                .frequency(c.getFrequency())
                .address(c.getAddress())
                .latitude(c.getLatitude())
                .longitude(c.getLongitude())
                .area(c.getArea())
                .city(c.getCity())
                .state(c.getState())
                .escalationLevel(c.getEscalationLevel())
                .createdAt(c.getCreatedAt())
                .resolvedAt(c.getResolvedAt())
                .assignedOfficerId(c.getAssignedOfficer() != null ? c.getAssignedOfficer().getId() : null)
                .assignedOfficerName(c.getAssignedOfficer() != null ? c.getAssignedOfficer().getName() : null)
                .escalationDeadline(c.getEscalationDeadline())
                .currentWorkProgress(c.getCurrentWorkProgress())
                .citizenId(c.getCitizen().getId())
                .citizenName(c.getCitizen().getName())
                .voteCount(voteCount)
                .build();
    }

    private MediaResponse toMediaResponse(ComplaintMedia m) {
        return MediaResponse.builder()
                .id(m.getId())
                .url(m.getUrl())
                .publicId(m.getPublicId())
                .fileType(m.getFileType())
                .sizeBytes(m.getSizeBytes())
                .uploadedAt(m.getUploadedAt())
                .build();
    }

    @Transactional(readOnly = true)
    public List<FoodEscalationOfficer> listEscalationOfficers() {
        return foodEscalationOfficerRepository.findAll(org.springframework.data.domain.Sort.by("escalationLevel"));
    }

    @Transactional(readOnly = true)
    public List<ComplaintResponse> getAssignedComplaints(UUID officerId) {
        return complaintRepository.findByAssignedOfficerId(officerId).stream()
                .map(c -> toResponse(c, complaintVoteRepository.countByComplaintId(c.getId())))
                .collect(Collectors.toList());
    }

    @Transactional
    public ComplaintResponse updateProgress(String id, UUID officerId, String progress) {
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found: " + id));
        if (complaint.getAssignedOfficer() == null || !complaint.getAssignedOfficer().getId().equals(officerId)) {
            throw new ConflictException("Complaint is not assigned to you");
        }
        complaint.setCurrentWorkProgress(progress);
        if (complaint.getStatus() == ComplaintStatus.submitted || complaint.getStatus() == ComplaintStatus.assigned) {
            complaint.setStatus(ComplaintStatus.in_progress);
        }
        complaintRepository.save(complaint);
        return toResponse(complaint, complaintVoteRepository.countByComplaintId(id));
    }

    @Transactional
    public ComplaintResponse resolveComplaint(String id, UUID officerId) {
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found: " + id));
        if (complaint.getAssignedOfficer() == null || !complaint.getAssignedOfficer().getId().equals(officerId)) {
            throw new ConflictException("Complaint is not assigned to you");
        }
        complaint.setStatus(ComplaintStatus.resolved);
        complaint.setResolvedAt(Instant.now());
        complaint.setEscalationDeadline(null);
        complaintRepository.save(complaint);
        return toResponse(complaint, complaintVoteRepository.countByComplaintId(id));
    }
}
