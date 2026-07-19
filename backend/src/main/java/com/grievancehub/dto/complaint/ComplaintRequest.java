package com.grievancehub.dto.complaint;

import com.grievancehub.model.enums.Severity;
import com.grievancehub.model.enums.Urgency;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.Instant;

@Data
public class ComplaintRequest {

    @NotBlank
    @Size(max = 150)
    private String title;

    @NotBlank
    private String description;

    @NotBlank
    @Size(max = 50)
    private String category;

    @NotBlank
    @Size(max = 100)
    private String subCategory;

    @NotNull
    private Severity severity;

    @NotNull
    private Urgency urgency;

    @NotBlank
    @Size(max = 100)
    private String affectedArea;

    @NotNull
    private Instant timeOfOccurrence;

    @NotBlank
    @Size(max = 30)
    private String frequency;

    @NotBlank
    private String address;

    @NotNull
    private Double latitude;

    @NotNull
    private Double longitude;

    @Size(max = 100)
    private String area;

    @Size(max = 100)
    private String city;

    @Size(max = 100)
    private String state;
}
