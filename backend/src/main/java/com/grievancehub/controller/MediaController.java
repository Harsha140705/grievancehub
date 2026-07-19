package com.grievancehub.controller;

import com.grievancehub.dto.media.UploadSignatureResponse;
import com.grievancehub.service.CloudinaryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST controller for media-related operations.
 *
 * <p>Currently exposes a single authenticated endpoint that provides a short-lived
 * Cloudinary upload signature, enabling the browser to push media files directly to
 * Cloudinary's CDN without routing binary data through this server.
 *
 * <p>The {@code /api/v1/media/signature} route requires an authenticated JWT
 * (configured in {@code SecurityConfig}) to prevent anonymous callers from consuming
 * Cloudinary upload quota.
 */
@Slf4j
@RestController
@RequestMapping("/api/v1/media")
@RequiredArgsConstructor
public class MediaController {

    private final CloudinaryService cloudinaryService;

    // -----------------------------------------------------------------------
    // GET /api/v1/media/signature
    // -----------------------------------------------------------------------

    /**
     * Returns a fresh Cloudinary upload signature for the authenticated user.
     *
     * <p>The client should:
     * <ol>
     *   <li>Call this endpoint immediately before the upload action.</li>
     *   <li>Use the returned {@code signature}, {@code timestamp}, and {@code apiKey}
     *       as form fields in a multipart POST to
     *       {@code https://api.cloudinary.com/v1_1/{cloudName}/auto/upload}.</li>
     *   <li>Store the Cloudinary public_id and secure_url returned by Cloudinary and
     *       attach them to the complaint payload sent to
     *       {@code POST /api/v1/complaints/{id}/media}.</li>
     * </ol>
     *
     * <p>The signature expires after one hour (Cloudinary policy); a new call to this
     * endpoint is required for each upload session.
     *
     * @param userDetails the authenticated principal injected by Spring Security
     * @return 200 OK with {@link UploadSignatureResponse}
     */
    @GetMapping("/signature")
    public ResponseEntity<UploadSignatureResponse> getUploadSignature(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        log.debug("MediaController.getUploadSignature: requested by user={}", userDetails.getUsername());
        UploadSignatureResponse response = cloudinaryService.generateSignature();
        return ResponseEntity.ok(response);
    }
}
