package com.grievancehub.model.enums;

public enum ComplaintStatus {
    submitted,
    assigned,
    in_progress,
    resolved,
    escalated,
    escalated_to_max;

    public String toDbValue() {
        return name().replace('_', '-');
    }

    public static ComplaintStatus fromDbValue(String value) {
        return valueOf(value.replace('-', '_'));
    }
}
