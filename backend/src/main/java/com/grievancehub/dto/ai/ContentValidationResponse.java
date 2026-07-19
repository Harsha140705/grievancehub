package com.grievancehub.dto.ai;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * AI moderation assessment returned by {@code POST /api/v1/ai/validate-content}.
 *
 * <p>Values are parsed from the structured JSON that Gemini is instructed to produce.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContentValidationResponse {

    /**
     * Spam likelihood score from 0 (clean) to 100 (definite spam).
     */
    private int spamScore;

    /**
     * {@code true} if the submission contains abusive, offensive, or
     * threatening language.
     */
    private boolean isAbusive;

    /**
     * Specific phrase or excerpt that triggered a flag, or an empty string
     * when no problematic content was detected.
     */
    private String flaggedText;
}
