package com.procurement.service;

import com.procurement.dto.LoginRequest;
import com.procurement.dto.LoginResponse;
import com.procurement.entity.AppUser;
import com.procurement.entity.UserRole;
import com.procurement.exception.AuthException;
import com.procurement.repository.AppUserRepository;
import com.procurement.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock AppUserRepository userRepository;
    @Mock PasswordEncoder passwordEncoder;
    @Mock JwtService jwtService;
    @InjectMocks AuthService authService;

    private AppUser activeUser(int failedAttempts, LocalDateTime lockedUntil) {
        AppUser u = new AppUser();
        u.setId(1L);
        u.setFullName("Rohan Patil");
        u.setEmail("rohan.patil@procureflow.local");
        u.setPasswordHash("hashed");
        u.setRole(UserRole.REQUESTER);
        u.setDepartment("Fabrication");
        u.setActive(true);
        u.setFailedAttempts(failedAttempts);
        u.setLockedUntil(lockedUntil);
        return u;
    }

    @Test
    void loginSuccessResetsFailuresAndReturnsJwt() {
        AppUser u = activeUser(2, null);
        when(userRepository.findByEmailIgnoreCase("rohan.patil@procureflow.local")).thenReturn(Optional.of(u));
        when(passwordEncoder.matches("Requester@1234", "hashed")).thenReturn(true);
        when(jwtService.generateToken(u)).thenReturn("fake.jwt.token");
        when(jwtService.getExpirationSeconds()).thenReturn(28800L);

        LoginResponse res = authService.login(new LoginRequest("rohan.patil@procureflow.local", "Requester@1234"));

        assertEquals("fake.jwt.token", res.token());
        assertEquals(0, u.getFailedAttempts());
        assertNull(u.getLockedUntil());
        assertNotNull(u.getLastLogin());
        verify(userRepository).save(u);
    }

    @Test
    void fifthFailedLoginLocksAccountFor15Minutes() {
        AppUser u = activeUser(4, null);
        when(userRepository.findByEmailIgnoreCase("rohan.patil@procureflow.local")).thenReturn(Optional.of(u));
        when(passwordEncoder.matches("wrong", "hashed")).thenReturn(false);

        AuthException ex = assertThrows(AuthException.class,
                () -> authService.login(new LoginRequest("rohan.patil@procureflow.local", "wrong")));

        assertEquals(HttpStatus.LOCKED, ex.getStatus());
        assertEquals(5, u.getFailedAttempts());
        assertNotNull(u.getLockedUntil());
        assertTrue(u.getLockedUntil().isAfter(LocalDateTime.now().plusMinutes(14)));
        verify(userRepository).save(any(AppUser.class));
    }

    @Test
    void lockedAccountRejectsLoginEvenWithValidPassword() {
        AppUser u = activeUser(5, LocalDateTime.now().plusMinutes(10));
        when(userRepository.findByEmailIgnoreCase("rohan.patil@procureflow.local")).thenReturn(Optional.of(u));

        AuthException ex = assertThrows(AuthException.class,
                () -> authService.login(new LoginRequest("rohan.patil@procureflow.local", "Requester@1234")));

        assertEquals(HttpStatus.LOCKED, ex.getStatus());
        verify(passwordEncoder, never()).matches(any(), any());
    }

    @Test
    void inactiveAccountReturnsForbidden() {
        AppUser u = activeUser(0, null);
        u.setActive(false);
        when(userRepository.findByEmailIgnoreCase("rohan.patil@procureflow.local")).thenReturn(Optional.of(u));

        AuthException ex = assertThrows(AuthException.class,
                () -> authService.login(new LoginRequest("rohan.patil@procureflow.local", "Requester@1234")));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
    }
}
