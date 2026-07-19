package com.grievancehub.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

/**
 * Integration service for the Google Geocoding API.
 *
 * <p>Provides two operations:
 * <ul>
 *   <li><b>Reverse geocoding</b>: resolves a {@code (latitude, longitude)} pair to human-readable
 *       address components (area, city, state).</li>
 *   <li><b>Forward geocoding</b>: resolves a free-text address to a {@code (latitude, longitude)}
 *       coordinate pair.</li>
 * </ul>
 *
 * <p>Results are returned as a simple {@link GeocodingResult} record to keep the API surface
 * lightweight and avoid proliferating response DTOs.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GeocodingService {

    private final WebClient geocodingWebClient;
    private final ObjectMapper objectMapper;

    @Value("${app.geocoding.api-key:}")
    private String apiKey;

    // -----------------------------------------------------------------------
    // Public API
    // -----------------------------------------------------------------------

    /**
     * Reverse-geocodes a latitude/longitude pair into structured address components.
     *
     * <p>Calls {@code GET https://maps.googleapis.com/maps/api/geocode/json?latlng=...&key=...}
     * and extracts {@code locality} (city), {@code administrative_area_level_1} (state), and
     * {@code sublocality_level_1} (neighbourhood/area) from the first result.
     *
     * @param latitude  WGS-84 latitude
     * @param longitude WGS-84 longitude
     * @return {@link GeocodingResult} with area, city, and state populated (nulls if absent);
     *         returns an empty result if the API is unreachable or the key is unconfigured
     */
    public GeocodingResult reverseGeocode(double latitude, double longitude) {
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("GeocodingService: GOOGLE_GEOCODING_API_KEY is not configured; skipping reverse geocode");
            return GeocodingResult.empty();
        }

        String latlng = latitude + "," + longitude;
        log.debug("GeocodingService.reverseGeocode: latlng={}", latlng);

        try {
            String responseBody = geocodingWebClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/maps/api/geocode/json")
                            .queryParam("latlng", latlng)
                            .queryParam("key", apiKey)
                            .build())
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();

            return parseAddressComponents(responseBody);

        } catch (WebClientResponseException ex) {
            log.error("Geocoding API error during reverse geocode: status={}", ex.getStatusCode());
            return GeocodingResult.empty();
        } catch (Exception ex) {
            log.error("Unexpected error in GeocodingService.reverseGeocode", ex);
            return GeocodingResult.empty();
        }
    }

    /**
     * Forward-geocodes a free-text address to a coordinate pair.
     *
     * <p>Calls {@code GET https://maps.googleapis.com/maps/api/geocode/json?address=...&key=...}
     * and extracts the {@code location} object from the first geometry result.
     *
     * @param address free-text address string
     * @return {@link GeocodingResult} with latitude and longitude populated;
     *         returns an empty result on error or missing key
     */
    public GeocodingResult forwardGeocode(String address) {
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("GeocodingService: GOOGLE_GEOCODING_API_KEY is not configured; skipping forward geocode");
            return GeocodingResult.empty();
        }

        log.debug("GeocodingService.forwardGeocode: address={}", address);

        try {
            String responseBody = geocodingWebClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/maps/api/geocode/json")
                            .queryParam("address", address)
                            .queryParam("key", apiKey)
                            .build())
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();

            return parseGeometry(responseBody);

        } catch (WebClientResponseException ex) {
            log.error("Geocoding API error during forward geocode: status={}", ex.getStatusCode());
            return GeocodingResult.empty();
        } catch (Exception ex) {
            log.error("Unexpected error in GeocodingService.forwardGeocode", ex);
            return GeocodingResult.empty();
        }
    }

    // -----------------------------------------------------------------------
    // Internal parsing helpers
    // -----------------------------------------------------------------------

    /**
     * Parses address components from a Geocoding API JSON response body.
     * Extracts {@code locality} → city, {@code administrative_area_level_1} → state,
     * and {@code sublocality_level_1} → area from the first result's
     * {@code address_components} array.
     */
    private GeocodingResult parseAddressComponents(String responseBody) throws Exception {
        JsonNode root = objectMapper.readTree(responseBody);

        if (!"OK".equals(root.path("status").asText())) {
            log.warn("Geocoding API returned non-OK status: {}", root.path("status").asText());
            return GeocodingResult.empty();
        }

        JsonNode components = root.path("results").get(0).path("address_components");

        String area  = null;
        String city  = null;
        String state = null;

        for (JsonNode component : components) {
            JsonNode types = component.path("types");
            String longName = component.path("long_name").asText(null);

            for (JsonNode type : types) {
                switch (type.asText()) {
                    case "sublocality_level_1", "neighborhood" -> {
                        if (area == null) area = longName;
                    }
                    case "locality" -> city = longName;
                    case "administrative_area_level_1" -> state = longName;
                    default -> { /* ignore other types */ }
                }
            }
        }

        log.debug("Reverse geocode result: area={} city={} state={}", area, city, state);
        return new GeocodingResult(area, city, state, null, null);
    }

    /**
     * Parses latitude/longitude from a Geocoding API JSON response body.
     * Reads {@code results[0].geometry.location.lat} and {@code .lng}.
     */
    private GeocodingResult parseGeometry(String responseBody) throws Exception {
        JsonNode root = objectMapper.readTree(responseBody);

        if (!"OK".equals(root.path("status").asText())) {
            log.warn("Geocoding API returned non-OK status: {}", root.path("status").asText());
            return GeocodingResult.empty();
        }

        JsonNode location = root.path("results").get(0)
                .path("geometry")
                .path("location");

        double lat = location.path("lat").asDouble(0);
        double lng = location.path("lng").asDouble(0);

        log.debug("Forward geocode result: lat={} lng={}", lat, lng);
        return new GeocodingResult(null, null, null, lat, lng);
    }

    // -----------------------------------------------------------------------
    // Result record
    // -----------------------------------------------------------------------

    /**
     * Lightweight result object returned by both geocoding operations.
     *
     * <p>Fields are null when not populated by the specific operation.
     * For reverse geocoding, {@code area}, {@code city}, and {@code state} are set.
     * For forward geocoding, {@code latitude} and {@code longitude} are set.
     */
    public record GeocodingResult(
            String area,
            String city,
            String state,
            Double latitude,
            Double longitude
    ) {
        /** Returns a fully null/zero result used as a safe fallback on error. */
        public static GeocodingResult empty() {
            return new GeocodingResult(null, null, null, null, null);
        }
    }
}
