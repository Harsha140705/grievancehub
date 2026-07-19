package com.grievancehub.controller;

import com.grievancehub.dto.auth.AuthResponse;
import com.grievancehub.dto.auth.LoginRequest;
import com.grievancehub.dto.auth.SignupRequest;
import com.grievancehub.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * REST controller exposing public authentication endpoints.
 *
 * <p>All routes are prefixed with {@code /api/v1/auth} and are explicitly
 * permit-listed in {@link com.grievancehub.config.SecurityConfig} — no JWT is
 * required to call them.
 */
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    /**
     * Registers a new citizen / officer / admin account.
     *
     * <p>Bean Validation on {@link SignupRequest} enforces field-level constraints
     * (email format, password strength, required fields). Any violation is turned
     * into a structured {@code 400} response by
     * {@link com.grievancehub.exception.GlobalExceptionHandler}.
     *
     * @param request validated signup payload
     * @return {@code 201 Created} with a confirmation message on success
     */
    @PostMapping("/signup")
    public ResponseEntity<Map<String, String>> signup(@Valid @RequestBody SignupRequest request) {
        authService.signup(request);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(Map.of("message", "Account created successfully"));
    }

    /**
     * Authenticates an existing user and returns a signed JWT.
     *
     * <p>Invalid credentials produce a {@code 401 Unauthorized} via the
     * {@link com.grievancehub.exception.GlobalExceptionHandler#handleBadCredentials} handler.
     *
     * @param request validated login payload
     * @return {@code 200 OK} with an {@link AuthResponse} containing the JWT and user metadata
     */
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }
}
