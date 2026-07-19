package com.grievancehub.dto.auth;

import com.grievancehub.model.enums.Sector;
import com.grievancehub.model.enums.UserRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {

    private String token;
    private UUID userId;
    private String name;
    private String email;
    private UserRole role;
    private Sector sector;
}
