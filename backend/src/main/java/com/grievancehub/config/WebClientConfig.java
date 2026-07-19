package com.grievancehub.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

/**
 * Provides shared {@link WebClient} beans for external API integrations.
 *
 * <p>Each bean is pre-configured with a base URL so individual services only
 * need to supply path segments and query parameters.
 */
@Configuration
public class WebClientConfig {

    /**
     * WebClient targeted at the Google Generative Language (Gemini) API.
     *
     * @param props Gemini configuration properties
     * @return configured WebClient
     */
    @Bean
    public WebClient geminiWebClient(GeminiProperties props) {
        return WebClient.builder()
                .baseUrl(props.getBaseUrl())
                .defaultHeader("Content-Type", "application/json")
                .build();
    }

    /**
     * WebClient targeted at the Google Geocoding API.
     */
    @Bean
    public WebClient geocodingWebClient() {
        return WebClient.builder()
                .baseUrl("https://maps.googleapis.com")
                .build();
    }
}
