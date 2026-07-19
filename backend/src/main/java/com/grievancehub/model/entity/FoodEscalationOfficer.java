package com.grievancehub.model.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

/**
 * Read-only JPA entity that maps to the {@code v_food_escalation_officers} database view.
 *
 * <p>The view is defined in {@code database/seed.sql} and assigns each food-sector officer
 * a fixed escalation level (1–4) based on their email address.  This entity must never be
 * modified or deleted through JPA — the view is intentionally not updatable.
 */
@Entity
@Table(name = "v_food_escalation_officers")
@Getter
@NoArgsConstructor
public class FoodEscalationOfficer {

    /** Maps to {@code users.id} exposed by the view. */
    @Id
    @Column(name = "id")
    private UUID id;

    @Column(name = "name", length = 100)
    private String name;

    @Column(name = "email", length = 150)
    private String email;

    @Column(name = "phone", length = 20)
    private String phone;

    /**
     * Escalation level 1–4 as computed by the {@code CASE} expression in the view.
     * Level 1 = first-line field officer, Level 4 = senior authority.
     */
    @Column(name = "escalation_level")
    private Integer escalationLevel;
}
