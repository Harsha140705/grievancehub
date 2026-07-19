package com.grievancehub.service;

import com.grievancehub.config.CloudinaryProperties;
import com.grievancehub.dto.media.UploadSignatureResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;

/**
 * Generates pre-signed credentials for client-side direct uploads to Cloudinary.
 *
 * <p>Instead of proxying file bytes through the backend (expensive in memory and bandwidth),
 * the browser receives a signed parameter set and uploads directly to Cloudinary's servers.
 * The signature is computed server-side using the API secret so the secret is never exposed
 * to the client.
 *
 * <p>Signature algorithm (Cloudinary v1):
 * <ol>
 *   <li>Sort all upload parameters alphabetically by key.</li>
 *   <li>Concatenate them as {@code key=value&key=value...}.</li>
 *   <li>Append the API secret: {@code <params><secret>}.</li>
 *   <li>SHA-1 hash the concatenated string and hex-encode the result.</li>
 * </ol>
 *
 * @see <a href="https://cloudinary.com/documentation/upload_images#generating_authentication_signatures">
 *     Cloudinary Authentication Signatures</a>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CloudinaryService {

    private final CloudinaryProperties cloudinaryProperties;

    /**
     * Generates a fresh upload signature valid for one upload session.
     *
     * <p>The timestamp is the current Unix epoch in seconds.  Cloudinary rejects
     * signatures older than one hour, so a new signature must be requested for
     * each upload action.
     *
     * @return {@link UploadSignatureResponse} containing the signature, timestamp,
     *         API key, cloud name, and optional upload preset
     */
    public UploadSignatureResponse generateSignature() {
        long timestamp = Instant.now().getEpochSecond();

        // Build the parameter string that will be signed.
        // Parameters must be sorted alphabetically by key name.
        // "timestamp" is the only required parameter here; extend this list
        // (e.g. "folder=complaints") if additional upload policies are needed.
        String paramsToSign = "timestamp=" + timestamp;

        String signature = sha1Hex(paramsToSign + cloudinaryProperties.getApiSecret());

        log.debug("CloudinaryService: generated upload signature for timestamp={}", timestamp);

        return UploadSignatureResponse.builder()
                .signature(signature)
                .timestamp(timestamp)
                .apiKey(cloudinaryProperties.getApiKey())
                .cloudName(cloudinaryProperties.getCloudName())
                .uploadPreset(null)   // set to a named preset string if one is configured
                .build();
    }

    // -----------------------------------------------------------------------
    // Internal helpers
    // -----------------------------------------------------------------------

    /**
     * Computes the SHA-1 hex digest of the given input string, encoded as UTF-8.
     *
     * @param input plaintext to hash
     * @return lowercase hex-encoded SHA-1 digest
     * @throws IllegalStateException if the JVM lacks SHA-1 support (should never happen)
     */
    private String sha1Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-1");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return bytesToHex(hash);
        } catch (NoSuchAlgorithmException e) {
            // SHA-1 is mandated by the Java SE specification — this is unreachable.
            throw new IllegalStateException("SHA-1 algorithm unavailable", e);
        }
    }

    private String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }
}
