package com.grievancehub.dto.media;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Response returned by {@code GET /api/v1/media/signature}.
 *
 * <p>The client should use these credentials to perform a signed, direct upload
 * to Cloudinary without routing the binary through the backend server.
 *
 * <p>Cloudinary upload endpoint:
 * {@code https://api.cloudinary.com/v1_1/{cloudName}/auto/upload}
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UploadSignatureResponse {

    /** SHA-1/SHA-256 HMAC signature of the upload parameters. */
    private String signature;

    /** Unix epoch timestamp (seconds) used in the signature calculation. */
    private long timestamp;

    /** Cloudinary API key — safe to send to the browser, not the secret. */
    private String apiKey;

    /** Cloudinary cloud name required to construct the upload URL. */
    private String cloudName;

    /**
     * Optional Cloudinary upload preset to apply transformations/policies
     * server-side without exposing them to the client.
     */
    private String uploadPreset;
}
