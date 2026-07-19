package com.grievancehub.dto.ai;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body for {@code POST /api/v1/ai/chatbot}.
 */
@Getter
@Setter
@NoArgsConstructor
public class ChatRequest {

    /**
     * The user's chat message to be forwarded to Gemini with system context.
     */
    @NotBlank(message = "message must not be blank")
    @Size(max = 2000, message = "message must not exceed 2000 characters")
    private String message;
}
