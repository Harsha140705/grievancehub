package com.grievancehub.dto.complaint;

import com.grievancehub.model.enums.MediaFileType;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class MediaResponse {

    private UUID id;
    private String url;
    private String publicId;
    private MediaFileType fileType;
    private Long sizeBytes;
    private Instant uploadedAt;
}
