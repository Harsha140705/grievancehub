package com.grievancehub.dto.ai;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body for {@code POST /api/v1/ai/validate-content}.
 */
@Getter
@Setter
@NoArgsConstructor
public class ContentValidationRequest {

    /**
     * The complaint description text to be assessed by Gemini for
     * spam likelihood, abusive language, and flagged phrases.
     */
    @NotBlank(message = "text must not be blank")
    @Size(min = 10, max = 5000, message = "text must be between 10 and 5000 characters")
    private String text;
}
