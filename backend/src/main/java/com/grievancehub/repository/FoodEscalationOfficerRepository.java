package com.grievancehub.repository;

import com.grievancehub.model.entity.FoodEscalationOfficer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

/**
 * Read-only repository for the {@code v_food_escalation_officers} database view.
 *
 * <p>Used by {@link com.grievancehub.service.EscalationService} to resolve
 * which food-sector officer should be assigned when escalating a complaint
 * from one level to the next.
 */
@Repository
public interface FoodEscalationOfficerRepository extends JpaRepository<FoodEscalationOfficer, UUID> {

    /**
     * Finds the officer designated for a specific escalation level (1–4).
     *
     * @param escalationLevel target level
     * @return the officer, or empty if no mapping exists for the level
     */
    Optional<FoodEscalationOfficer> findByEscalationLevel(Integer escalationLevel);
}
