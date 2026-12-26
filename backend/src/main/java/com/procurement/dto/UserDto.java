package com.procurement.dto;

import com.procurement.entity.UserRole;
import java.time.LocalDateTime;

public record UserDto(
        Long id,
        String fullName,
        String email,
        UserRole role,
        String department,
        boolean active,
        int failedAttempts,
        LocalDateTime lockedUntil,
        LocalDateTime lastLogin
) {
}
