package com.grievancehub.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Binds {@code app.escalation.deadlines.*} properties from application.properties.
 *
 * <p>Values are in <em>seconds</em> to keep the properties file compact:
 * <pre>
 *   app.escalation.deadlines.level1=30
 *   app.escalation.deadlines.level2=45
 *   app.escalation.deadlines.level3=60
 *   app.escalation.deadlines.level4=90
 * </pre>
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "app.escalation.deadlines")
public class EscalationProperties {

    /** Deadline seconds applied after assignment at level 1. Default: 30 s (demo). */
    private long level1 = 30L;

    /** Deadline seconds applied after escalation to level 2. Default: 45 s (demo). */
    private long level2 = 45L;

    /** Deadline seconds applied after escalation to level 3. Default: 60 s (demo). */
    private long level3 = 60L;

    /** Deadline seconds applied after escalation to level 4. Default: 90 s (demo). */
    private long level4 = 90L;

    /**
     * Returns the configured deadline (in seconds) for a given escalation level.
     *
     * @param level 1–4
     * @return deadline in seconds
     * @throws IllegalArgumentException for out-of-range level values
     */
    public long getDeadlineSeconds(int level) {
        return switch (level) {
            case 1 -> level1;
            case 2 -> level2;
            case 3 -> level3;
            case 4 -> level4;
            default -> throw new IllegalArgumentException("Escalation level must be 1–4, got: " + level);
        };
    }
}
