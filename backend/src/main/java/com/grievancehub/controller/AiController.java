package com.grievancehub.controller;

import com.grievancehub.dto.ai.ChatRequest;
import com.grievancehub.dto.ai.ChatResponse;
import com.grievancehub.dto.ai.ContentValidationRequest;
import com.grievancehub.dto.ai.ContentValidationResponse;
import com.grievancehub.service.GeminiService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST controller for AI-powered features.
 *
 * <p>All routes under {@code /api/v1/ai} are permitted for unauthenticated access
 * (see {@code SecurityConfig}) because:
 * <ul>
 *   <li>Content moderation should run before the user is logged in (pre-submit check).</li>
 *   <li>The chatbot is a public help assistant.</li>
 * </ul>
 *
 * <p>Rate-limiting and abuse prevention rely on the Gemini API's own quotas combined
 * with the server-side {@code @Size} validation on incoming text fields.
 */
@Slf4j
@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
public class AiController {

    private final GeminiService geminiService;

    // -----------------------------------------------------------------------
    // POST /api/v1/ai/chatbot
    // -----------------------------------------------------------------------

    /**
     * Proxies a citizen chat message to Gemini and returns the model's reply.
     *
     * <p>Gemini is seeded with a system prompt describing GrievanceHub's SDG 16 mission
     * so that all responses stay on-topic and professional.
     *
     * @param request {@link ChatRequest} — must contain a non-blank {@code message} ≤ 2 000 chars
     * @return 200 OK with a {@link ChatResponse} containing the model's text reply
     */
    @PostMapping("/chatbot")
    public ResponseEntity<ChatResponse> chatbot(
            @Valid @RequestBody ChatRequest request
    ) {
        log.debug("AiController.chatbot: received message of {} chars", request.getMessage().length());
        ChatResponse response = geminiService.chat(request.getMessage());
        return ResponseEntity.ok(response);
    }

    // -----------------------------------------------------------------------
    // POST /api/v1/ai/validate-content
    // -----------------------------------------------------------------------

    /**
     * Submits a complaint description to Gemini for content moderation.
     *
     * <p>The model returns a structured assessment of spam probability,
     * abusive language detection, and any flagged excerpt.  The frontend can use
     * this result to warn the citizen or block submission of harmful content.
     *
     * @param request {@link ContentValidationRequest} — must contain {@code text} (10–5 000 chars)
     * @return 200 OK with a {@link ContentValidationResponse} containing
     *         {@code spamScore}, {@code isAbusive}, and {@code flaggedText}
     */
    @PostMapping("/validate-content")
    public ResponseEntity<ContentValidationResponse> validateContent(
            @Valid @RequestBody ContentValidationRequest request
    ) {
        log.debug("AiController.validateContent: moderating {} chars", request.getText().length());
        ContentValidationResponse response = geminiService.validateContent(request.getText());
        return ResponseEntity.ok(response);
    }
}
