package com.grievancehub.service;

import com.grievancehub.dto.auth.AuthResponse;
import com.grievancehub.dto.auth.LoginRequest;
import com.grievancehub.dto.auth.SignupRequest;
import com.grievancehub.exception.BadRequestException;
import com.grievancehub.exception.ConflictException;
import com.grievancehub.model.entity.User;
import com.grievancehub.repository.UserRepository;
import com.grievancehub.security.JwtTokenProvider;
import com.grievancehub.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuthenticationManager authenticationManager;

    /**
     * Registers a new user account.
     *
     * <p>Validates email uniqueness, hashes the raw password, and persists the new
     * {@link User}. Bean-level password strength validation is already enforced by
     * the {@code @Pattern} constraint on {@link SignupRequest#getPassword()}.
     *
     * @param request the signup payload
     * @throws ConflictException   if the email address is already taken
     * @throws BadRequestException if an officer account is created without a sector
     */
    @Transactional
    public void signup(SignupRequest request) {
        if (userRepository.existsByEmail(request.getEmail().toLowerCase())) {
            throw new ConflictException("Email address is already registered: " + request.getEmail());
        }

        if (request.getRole() != null) {
            switch (request.getRole()) {
                case officer -> {
                    if (request.getSector() == null) {
                        throw new BadRequestException("Sector is required for officer accounts");
                    }
                }
                case admin -> {
                    // admin accounts require no additional validation here
                }
                default -> {
                    // citizen — no extra constraints
                }
            }
        }

        User user = User.builder()
                .name(request.getName().trim())
                .email(request.getEmail().toLowerCase().trim())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .role(request.getRole())
                .sector(request.getSector())
                .build();

        userRepository.save(user);
        log.info("New user registered: id={} role={}", user.getId(), user.getRole());
    }

    /**
     * Authenticates a user and issues a signed JWT token.
     *
     * <p>Delegates credential validation to Spring Security's {@link AuthenticationManager},
     * which internally uses {@link com.grievancehub.security.CustomUserDetailsService} and the
     * configured {@link PasswordEncoder}. On success, loads the resolved {@link UserPrincipal}
     * from the resulting {@link Authentication} and generates a JWT via {@link JwtTokenProvider}.
     *
     * @param request the login payload containing email and raw password
     * @return an {@link AuthResponse} containing the JWT and user attributes
     * @throws org.springframework.security.authentication.BadCredentialsException if credentials are invalid
     */
    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail().toLowerCase().trim(),
                        request.getPassword()
                )
        );

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();

        // We need the full User entity to pass to generateToken (includes sector, etc.)
        User user = userRepository.findByEmail(principal.getEmail())
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found in repository"));

        String token = jwtTokenProvider.generateToken(user);

        log.info("User logged in: id={} role={}", user.getId(), user.getRole());

        return AuthResponse.builder()
                .token(token)
                .userId(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .sector(user.getSector())
                .build();
    }
}
