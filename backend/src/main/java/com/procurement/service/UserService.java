package com.procurement.service;

import com.procurement.dto.*;
import com.procurement.entity.AppUser;
import com.procurement.entity.UserRole;
import com.procurement.exception.BusinessRuleException;
import com.procurement.exception.ConflictException;
import com.procurement.exception.ResourceNotFoundException;
import com.procurement.repository.AppUserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
public class UserService {

    private static final Set<String> ALLOWED_SORTS = Set.of("id", "fullName", "email", "role", "department", "active", "lastLogin");

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(AppUserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public PageResponse<UserDto> list(String search, String role, int page, int size, String sort) {
        Pageable pageable = ServiceUtils.buildPageable(page, size, sort, "id", ALLOWED_SORTS);

        Specification<AppUser> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("fullName")), pattern),
                        cb.like(cb.lower(root.get("email")), pattern),
                        cb.like(cb.lower(root.get("department")), pattern)
                ));
            }
            if (role != null && !role.isBlank()) {
                try {
                    UserRole parsed = UserRole.valueOf(role.trim().toUpperCase());
                    predicates.add(cb.equal(root.get("role"), parsed));
                } catch (IllegalArgumentException ex) {
                    throw new BusinessRuleException("Invalid role filter: " + role);
                }
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<AppUser> result = userRepository.findAll(spec, pageable);
        List<UserDto> content = result.getContent().stream().map(AuthService::toDto).toList();
        return new PageResponse<>(
                content, result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages(),
                result.isFirst(), result.isLast()
        );
    }

    @Transactional(readOnly = true)
    public UserDto getById(Long id) {
        return AuthService.toDto(findOrThrow(id));
    }

    @Transactional
    public UserDto create(CreateUserRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("A user with email '" + email + "' already exists.");
        }
        AppUser u = new AppUser();
        u.setFullName(req.fullName().trim());
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setRole(req.role());
        u.setDepartment(req.department().trim());
        u.setActive(req.active() == null ? Boolean.TRUE : req.active());
        u.setFailedAttempts(0);
        return AuthService.toDto(userRepository.save(u));
    }

    @Transactional
    public UserDto update(Long id, UpdateUserRequest req) {
        AppUser u = findOrThrow(id);
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new ConflictException("A user with email '" + email + "' already exists.");
        }
        u.setFullName(req.fullName().trim());
        u.setEmail(email);
        u.setRole(req.role());
        u.setDepartment(req.department().trim());
        if (req.active() != null) {
            u.setActive(req.active());
        }
        return AuthService.toDto(userRepository.save(u));
    }

    @Transactional
    public UserDto deactivate(Long id) {
        AppUser u = findOrThrow(id);
        u.setActive(Boolean.FALSE);
        return AuthService.toDto(userRepository.save(u));
    }

    @Transactional
    public UserDto activate(Long id) {
        AppUser u = findOrThrow(id);
        u.setActive(Boolean.TRUE);
        u.setFailedAttempts(0);
        u.setLockedUntil(null);
        return AuthService.toDto(userRepository.save(u));
    }

    @Transactional
    public UserDto resetPassword(Long id, ResetPasswordRequest req) {
        AppUser u = findOrThrow(id);
        u.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        u.setFailedAttempts(0);
        u.setLockedUntil(null);
        return AuthService.toDto(userRepository.save(u));
    }

    private AppUser findOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
    }
}
