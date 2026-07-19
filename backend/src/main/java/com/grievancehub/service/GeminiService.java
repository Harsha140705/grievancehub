package com.grievancehub.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.grievancehub.config.GeminiProperties;
import com.grievancehub.dto.ai.ChatResponse;
import com.grievancehub.dto.ai.ContentValidationResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.util.List;
import java.util.Map;

/**
 * Integration service for the Google Gemini Generative Language API.
 *
 * <p>Uses the pre-configured {@code geminiWebClient} bean (base URL already set) and
 * appends the API key as a query parameter on every request — never in a header —
 * to match the Gemini REST API contract.
 *
 * <p>Two capabilities are exposed:
 * <ol>
 *   <li><b>Content moderation</b>: Structured JSON assessment of spam, abusive language,
 *       and flagged text extracted from a citizen's complaint submission.</li>
 *   <li><b>Chatbot proxy</b>: Free-form conversation with the model, pre-seeded with a
 *       system context describing GrievanceHub's SDG 16 mission.</li>
 * </ol>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GeminiService {

    private final WebClient geminiWebClient;
    private final GeminiProperties geminiProperties;
    private final ObjectMapper objectMapper;

    // -----------------------------------------------------------------------
    // System prompt — shared across both capabilities
    // -----------------------------------------------------------------------

    private static final String SYSTEM_CONTEXT = """
            You are an AI assistant embedded in GrievanceHub, a citizen grievance portal \
            built to advance SDG 16 (Peace, Justice and Strong Institutions) in India. \
            Your role is to help citizens file complaints about food safety, roads, electricity, \
            and education services. Always be professional, empathetic, and concise. \
            Respond only in English unless the citizen writes in another language first.""";

    // -----------------------------------------------------------------------
    // Content moderation
    // -----------------------------------------------------------------------

    /**
     * Sends the supplied {@code text} to Gemini and requests a structured JSON
     * assessment containing spam score, abusive flag, and any flagged excerpt.
     *
     * <p>The model is instructed to respond with a single JSON object matching:
     * <pre>
     * { "spamScore": 0-100, "isAbusive": true|false, "flaggedText": "..." }
     * </pre>
     *
     * @param text complaint description to moderate (max 5 000 chars)
     * @return parsed {@link ContentValidationResponse}; defaults to a clean result on error
     */
    public ContentValidationResponse validateContent(String text) {
        String prompt = String.format("""
                You are a content moderation assistant. Analyse the following citizen complaint text \
                and respond ONLY with a valid JSON object — no markdown, no explanation — in this exact shape:
                {"spamScore":<0-100>,"isAbusive":<true|false>,"flaggedText":"<excerpt or empty string>"}
                
                Complaint text:
                \"\"\"%s\"\"\"""", text);

        log.debug("GeminiService.validateContent: sending {} chars to model={}", text.length(), geminiProperties.getModel());

        try {
            String rawJson = callGemini(prompt);
            JsonNode root = objectMapper.readTree(rawJson);

            ContentValidationResponse result = ContentValidationResponse.builder()
                    .spamScore(root.path("spamScore").asInt(0))
                    .isAbusive(root.path("isAbusive").asBoolean(false))
                    .flaggedText(root.path("flaggedText").asText(""))
                    .build();

            log.info("Content validation complete: spamScore={} isAbusive={}", result.getSpamScore(), result.isAbusive());
            return result;

        } catch (WebClientResponseException ex) {
            log.error("Gemini API error during content validation: status={} body={}", ex.getStatusCode(), ex.getResponseBodyAsString());
            return safeDefault();
        } catch (Exception ex) {
            log.error("Unexpected error parsing Gemini content validation response", ex);
            return safeDefault();
        }
    }

    // -----------------------------------------------------------------------
    // Chatbot proxy
    // -----------------------------------------------------------------------

    /**
     * Forwards the citizen's {@code message} to Gemini, prefixed with the
     * GrievanceHub system context, and returns the model's reply.
     *
     * @param message user's chat input (max 2 000 chars)
     * @return {@link ChatResponse} containing the model's text reply
     */
    public ChatResponse chat(String message) {
        String prompt = SYSTEM_CONTEXT + "\n\nCitizen: " + message + "\n\nAssistant:";

        log.debug("GeminiService.chat: forwarding message of {} chars", message.length());

        try {
            String reply = callGemini(prompt);
            log.debug("GeminiService.chat: received reply of {} chars", reply.length());
            return new ChatResponse(reply);
        } catch (WebClientResponseException ex) {
            log.error("Gemini API error during chat: status={} body={}", ex.getStatusCode(), ex.getResponseBodyAsString());
            return new ChatResponse("I'm temporarily unavailable. Please try again shortly.");
        } catch (Exception ex) {
            log.error("Unexpected error in GeminiService.chat", ex);
            return new ChatResponse("I'm temporarily unavailable. Please try again shortly.");
        }
    }

    // -----------------------------------------------------------------------
    // Internal helpers
    // -----------------------------------------------------------------------

    /**
     * Calls the Gemini {@code generateContent} REST endpoint synchronously and
     * returns the first candidate's text output.
     *
     * <p>Request body shape (Gemini v1beta):
     * <pre>
     * {
     *   "contents": [{ "parts": [{ "text": "..." }] }]
     * }
     * </pre>
     *
     * @param prompt fully assembled prompt string
     * @return raw text returned by the model
     * @throws WebClientResponseException on 4xx / 5xx from the Gemini API
     */
    private String callGemini(String prompt) throws Exception {
        String path = "/v1beta/models/" + geminiProperties.getModel() + ":generateContent";

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", prompt)))
                )
        );

        String responseBody = geminiWebClient.post()
                .uri(uriBuilder -> uriBuilder
                        .path(path)
                        .queryParam("key", geminiProperties.getApiKey())
                        .build())
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(String.class)
                .block();

        // Navigate: candidates[0].content.parts[0].text
        JsonNode root = objectMapper.readTree(responseBody);
        return root
                .path("candidates").get(0)
                .path("content")
                .path("parts").get(0)
                .path("text")
                .asText("");
    }

    /** Safe default used when Gemini is unreachable or returns an unparseable response. */
    private ContentValidationResponse safeDefault() {
        return ContentValidationResponse.builder()
                .spamScore(0)
                .isAbusive(false)
                .flaggedText("")
                .build();
    }
}
