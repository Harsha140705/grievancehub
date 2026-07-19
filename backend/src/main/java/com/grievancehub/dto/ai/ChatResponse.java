package com.grievancehub.dto.ai;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Response envelope returned by {@code POST /api/v1/ai/chatbot}.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatResponse {

    /**
     * Gemini's reply text, already extracted from the raw API response.
     */
    private String reply;
}
