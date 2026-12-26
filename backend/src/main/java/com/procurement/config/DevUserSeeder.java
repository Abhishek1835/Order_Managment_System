package com.procurement.config;

import com.procurement.entity.AppUser;
import com.procurement.entity.UserRole;
import com.procurement.repository.AppUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Profile("dev")
public class DevUserSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevUserSeeder.class);

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DevUserSeeder(AppUserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        seedIfMissing("Admin User",      "admin@procureflow.local",      "Admin@1234",     UserRole.ADMIN,      "IT / Administration");
        seedIfMissing("Priya Deshmukh",  "manager@procureflow.local",    "Manager@1234",   UserRole.MANAGER,    "Procurement");
        seedIfMissing("Siddharth Joshi", "executive@procureflow.local",  "Exec@1234",      UserRole.EXECUTIVE,  "Procurement");
        seedIfMissing("Ananya Kulkarni", "dataadmin@procureflow.local",  "DataAdmin@1234", UserRole.DATA_ADMIN, "Master Data");
        seedIfMissing("Rohan Patil",     "rohan.patil@procureflow.local","Requester@1234", UserRole.REQUESTER,  "Fabrication");
        seedIfMissing("Deepa Nair",      "deepa.nair@procureflow.local", "Requester@1234", UserRole.REQUESTER,  "Maintenance");
    }

    private void seedIfMissing(String fullName, String email, String rawPassword, UserRole role, String department) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        AppUser user = new AppUser();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setDepartment(department);
        user.setActive(Boolean.TRUE);
        user.setFailedAttempts(0);
        userRepository.save(user);
        log.info("Seeded dev user: {} ({})", email, role);
    }
}
