package com.procurement.service;

import com.procurement.dto.ChangePasswordRequest;
import com.procurement.dto.LoginRequest;
import com.procurement.dto.LoginResponse;
import com.procurement.dto.UserDto;
import com.procurement.entity.AppUser;
import com.procurement.exception.AuthException;
import com.procurement.exception.BusinessRuleException;
import com.procurement.exception.ResourceNotFoundException;
import com.procurement.repository.AppUserRepository;
import com.procurement.security.JwtService;
import com.procurement.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;

@Service
public class AuthService {

    public static final int MAX_FAILED_ATTEMPTS = 5;
    public static final int LOCK_MINUTES = 15;

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(AppUserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public LoginResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        AppUser user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new AuthException(HttpStatus.FORBIDDEN, "Your account is deactivated. Please contact the administrator.");
        }

        LocalDateTime now = LocalDateTime.now();
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(now)) {
            long minsLeft = Math.max(1, Duration.between(now, user.getLockedUntil()).toMinutes() + 1);
            throw new AuthException(HttpStatus.LOCKED,
                    "Account is temporarily locked due to too many failed attempts. Try again in " + minsLeft + " minute(s).");
        }

        // Clear expired lock automatically
        if (user.getLockedUntil() != null && !user.getLockedUntil().isAfter(now)) {
            user.setLockedUntil(null);
            user.setFailedAttempts(0);
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            int attempts = (user.getFailedAttempts() == null ? 0 : user.getFailedAttempts()) + 1;
            user.setFailedAttempts(attempts);
            if (attempts >= MAX_FAILED_ATTEMPTS) {
                user.setLockedUntil(now.plusMinutes(LOCK_MINUTES));
                userRepository.save(user);
                throw new AuthException(HttpStatus.LOCKED,
                        "Account locked for " + LOCK_MINUTES + " minutes after " + MAX_FAILED_ATTEMPTS + " failed login attempts.");
            }
            userRepository.save(user);
            int remaining = MAX_FAILED_ATTEMPTS - attempts;
            throw new AuthException(HttpStatus.UNAUTHORIZED,
                    "Invalid email or password. " + remaining + " attempt(s) remaining before lockout.");
        }

        user.setFailedAttempts(0);
        user.setLockedUntil(null);
        user.setLastLogin(now);
        userRepository.save(user);

        String token = jwtService.generateToken(user);
        return new LoginResponse(token, "Bearer", jwtService.getExpirationSeconds(), toDto(user));
    }

    @Transactional(readOnly = true)
    public UserDto me() {
        AppUser current = SecurityUtils.getCurrentUser()
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "Not authenticated."));
        AppUser fresh = userRepository.findById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return toDto(fresh);
    }

    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        AppUser current = SecurityUtils.getCurrentUser()
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "Not authenticated."));
        AppUser user = userRepository.findById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessRuleException("Current password is incorrect.");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw new BusinessRuleException("New password must be different from the current password.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    public static UserDto toDto(AppUser u) {
        return new UserDto(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getRole(),
                u.getDepartment(),
                Boolean.TRUE.equals(u.getActive()),
                u.getFailedAttempts() == null ? 0 : u.getFailedAttempts(),
                u.getLockedUntil(),
                u.getLastLogin()
        );
    }
}
