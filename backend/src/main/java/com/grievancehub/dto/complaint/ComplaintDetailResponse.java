package com.grievancehub.dto.complaint;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ComplaintDetailResponse {

    private ComplaintResponse complaint;
    private long voteCount;
    private List<MediaResponse> media;
}
