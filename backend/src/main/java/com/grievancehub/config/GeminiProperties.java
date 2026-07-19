package com.grievancehub.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Binds {@code app.gemini.*} properties from application.properties.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "app.gemini")
public class GeminiProperties {

    /** Gemini API key (env: GEMINI_API_KEY). */
    private String apiKey = "";

    /** Base URL for the Generative Language API. */
    private String baseUrl = "https://generativelanguage.googleapis.com";

    /** Model identifier, e.g. {@code gemini-1.5-flash}. */
    private String model = "gemini-1.5-flash";
}
