package com.grievancehub.service;

import com.grievancehub.model.entity.Complaint;
import com.grievancehub.model.enums.ComplaintStatus;
import com.grievancehub.repository.ComplaintRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Background scheduler that periodically checks for overdue food-category complaints
 * and drives the automated escalation engine.
 *
 * <p>The scheduler runs every 10 seconds ({@code fixedDelay = 10 000 ms}) with a fixed
 * delay rather than a fixed rate so that the next execution only starts once the
 * current one completes — preventing overlapping runs if a batch takes longer than
 * expected (e.g. during database pressure).
 *
 * <p><b>Decision logic per complaint:</b>
 * <ul>
 *   <li>{@code escalationLevel < 4}: delegate to {@link EscalationService#escalate} to
 *       increment the level, reassign the officer, and reset the deadline.</li>
 *   <li>{@code escalationLevel == 4}: mark the complaint as
 *       {@link ComplaintStatus#escalated_to_max} and clear the deadline so the scheduler
 *       ignores it in future runs.</li>
 * </ul>
 *
 * <p>Only statuses that indicate an open, unresolved complaint are considered:
 * {@code submitted}, {@code assigned}, {@code in_progress}, and {@code escalated}.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class EscalationScheduler {

    private final ComplaintRepository complaintRepository;
    private final EscalationService   escalationService;

    /** Statuses indicating the complaint is still open and eligible for escalation. */
    private static final List<ComplaintStatus> ACTIVE_STATUSES = List.of(
            ComplaintStatus.submitted,
            ComplaintStatus.assigned,
            ComplaintStatus.in_progress,
            ComplaintStatus.escalated
    );

    // -----------------------------------------------------------------------
    // Scheduled task
    // -----------------------------------------------------------------------

    /**
     * Main scheduled method — executed every 10 seconds after the previous run finishes.
     *
     * <p>Queries {@link ComplaintRepository#findOverdueFoodComplaints} for food complaints
     * whose {@code escalation_deadline} has passed and whose status is still active.
     * Each matching complaint is processed individually within its own transaction.
     */
    @Scheduled(fixedDelay = 10_000)
    public void processOverdueEscalations() {
        Instant now = Instant.now();
        log.debug("EscalationScheduler: scanning for overdue food complaints at {}", now);

        List<Complaint> overdueComplaints = complaintRepository.findOverdueFoodComplaints(ACTIVE_STATUSES, now);

        if (overdueComplaints.isEmpty()) {
            log.debug("EscalationScheduler: no overdue food complaints found");
            return;
        }

        log.info("EscalationScheduler: found {} overdue food complaint(s)", overdueComplaints.size());

        for (Complaint complaint : overdueComplaints) {
            try {
                processComplaint(complaint);
            } catch (Exception ex) {
                // Catch per-complaint exceptions so that one bad record does not
                // prevent the rest of the batch from being processed.
                log.error("EscalationScheduler: failed to process complaint={} — {}",
                        complaint.getId(), ex.getMessage(), ex);
            }
        }
    }

    // -----------------------------------------------------------------------
    // Per-complaint processing
    // -----------------------------------------------------------------------

    /**
     * Processes a single overdue complaint.  Runs inside a new transaction so that
     * a failure here rolls back only this complaint's changes, not the entire batch.
     *
     * @param complaint the overdue complaint to evaluate
     */
    @Transactional
    protected void processComplaint(Complaint complaint) {
        int level = complaint.getEscalationLevel();

        if (level < 4) {
            log.info("EscalationScheduler: escalating complaint={} from level {}", complaint.getId(), level);
            escalationService.escalate(complaint);
            complaintRepository.save(complaint);

        } else {
            // Already at maximum level — mark as such and clear the deadline
            // so this complaint is excluded from future scheduler runs.
            log.info("EscalationScheduler: complaint={} reached max escalation level; marking as escalated-to-max",
                    complaint.getId());

            complaint.setStatus(ComplaintStatus.escalated_to_max);
            complaint.setEscalationDeadline(null);   // exclude from future deadline queries
            complaintRepository.save(complaint);
        }
    }
}
