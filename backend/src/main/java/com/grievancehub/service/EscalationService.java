package com.grievancehub.service;

import com.grievancehub.config.EscalationProperties;
import com.grievancehub.model.entity.Complaint;
import com.grievancehub.model.entity.EscalationHistory;
import com.grievancehub.model.entity.FoodEscalationOfficer;
import com.grievancehub.model.entity.User;
import com.grievancehub.model.enums.ComplaintStatus;
import com.grievancehub.repository.EscalationHistoryRepository;
import com.grievancehub.repository.FoodEscalationOfficerRepository;
import com.grievancehub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Escalation engine responsible for moving food-sector complaints up one authority level.
 *
 * <p>The escalation sequence for the food category is defined in the
 * {@code v_food_escalation_officers} database view and seed data:
 * <ol>
 *   <li>Level 1 — Dr. Rajesh Kumar (field officer)</li>
 *   <li>Level 2 — Ms. Priya Sharma</li>
 *   <li>Level 3 — Mr. Amit Singh</li>
 *   <li>Level 4 — Dr. Sunita Verma (senior authority / maximum level)</li>
 * </ol>
 *
 * <p>Each escalation:
 * <ul>
 *   <li>Increments {@code complaint.escalationLevel}.</li>
 *   <li>Resolves the new assigned officer from the view via
 *       {@link FoodEscalationOfficerRepository#findByEscalationLevel}.</li>
 *   <li>Sets a new {@code escalationDeadline} from configured properties.</li>
 *   <li>Persists an {@link EscalationHistory} entry with a snapshot of the work log.</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EscalationService {

    private final EscalationHistoryRepository escalationHistoryRepository;
    private final FoodEscalationOfficerRepository foodEscalationOfficerRepository;
    private final UserRepository userRepository;
    private final EscalationProperties escalationProperties;

    // -----------------------------------------------------------------------
    // Core escalation logic
    // -----------------------------------------------------------------------

    /**
     * Escalates {@code complaint} from its current level to {@code (currentLevel + 1)}.
     *
     * <p>This method is idempotent-safe in the sense that the caller
     * ({@link EscalationScheduler}) must guard against escalating beyond level 4.
     *
     * @param complaint the overdue complaint to escalate (must be in a JPA-managed context
     *                  so that saving it commits via the caller's transaction)
     */
    @Transactional
    public void escalate(Complaint complaint) {
        int fromLevel = complaint.getEscalationLevel();
        int toLevel   = fromLevel + 1;

        log.info("EscalationService: escalating complaint={} from level {} to level {}",
                complaint.getId(), fromLevel, toLevel);

        // 1. Snapshot current state for history before mutating
        User fromOfficer = complaint.getAssignedOfficer();
        Map<String, Object> workLogSnapshot = buildWorkLogSnapshot(complaint);

        // 2. Resolve new officer from v_food_escalation_officers
        Optional<FoodEscalationOfficer> officerView = foodEscalationOfficerRepository.findByEscalationLevel(toLevel);
        User toOfficer = null;

        if (officerView.isPresent()) {
            UUID officerId = officerView.get().getId();
            toOfficer = userRepository.findById(officerId).orElse(null);
            if (toOfficer != null) {
                log.debug("EscalationService: assigning officer={} (level {})", toOfficer.getName(), toLevel);
            } else {
                log.warn("EscalationService: officer from view not found in users table for level={}", toLevel);
            }
        } else {
            log.warn("EscalationService: no officer mapping found for escalation level={}", toLevel);
        }

        // 3. Compute new deadline
        long deadlineSeconds = escalationProperties.getDeadlineSeconds(toLevel);
        Instant newDeadline  = Instant.now().plusSeconds(deadlineSeconds);

        // 4. Mutate complaint fields
        complaint.setEscalationLevel(toLevel);
        complaint.setAssignedOfficer(toOfficer);
        complaint.setEscalationDeadline(newDeadline);
        complaint.setStatus(ComplaintStatus.escalated);

        // 5. Persist escalation history entry
        EscalationHistory historyEntry = EscalationHistory.builder()
                .complaint(complaint)
                .fromLevel(fromLevel)
                .toLevel(toLevel)
                .fromOfficer(fromOfficer)
                .toOfficer(toOfficer)
                .reason("Automated escalation: complaint overdue at level " + fromLevel)
                .preservedWorkLog(workLogSnapshot)
                .build();

        escalationHistoryRepository.save(historyEntry);

        log.info("EscalationService: escalation complete for complaint={} newDeadline={} newOfficer={}",
                complaint.getId(), newDeadline,
                toOfficer != null ? toOfficer.getName() : "UNASSIGNED");
    }

    // -----------------------------------------------------------------------
    // Internal helpers
    // -----------------------------------------------------------------------

    /**
     * Builds a JSON-serialisable snapshot of the complaint's current progress.
     *
     * <p>This snapshot is stored in {@code escalation_history.preserved_work_log} (JSONB)
     * to provide an immutable audit trail of what was done before the hand-off.
     */
    private Map<String, Object> buildWorkLogSnapshot(Complaint complaint) {
        Map<String, Object> snapshot = new HashMap<>();
        snapshot.put("capturedAt", Instant.now().toString());
        snapshot.put("status", complaint.getStatus() != null ? complaint.getStatus().toDbValue() : null);
        snapshot.put("escalationLevelAtCapture", complaint.getEscalationLevel());
        snapshot.put("currentWorkProgress", complaint.getCurrentWorkProgress());
        snapshot.put("escalationDeadlineAtCapture",
                complaint.getEscalationDeadline() != null ? complaint.getEscalationDeadline().toString() : null);
        return snapshot;
    }
}
