package com.eventora.identity;

import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/identity")
public class AdminIdentityController {

    private final IdentityService identityService;
    private final UserRepository userRepository;

    public AdminIdentityController(IdentityService identityService, UserRepository userRepository) {
        this.identityService = identityService;
        this.userRepository = userRepository;
    }

    @GetMapping("/overview")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> overview(Authentication authentication) {
        User admin = identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
        return ResponseEntity.ok(Map.of(
                "adminEmail", admin.getEmail(),
                "totalUsers", userRepository.count()
        ));
    }
}
