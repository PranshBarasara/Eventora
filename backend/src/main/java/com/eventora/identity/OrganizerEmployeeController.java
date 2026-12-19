package com.eventora.identity;

import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/organizer")
public class OrganizerEmployeeController {

    private final IdentityService identityService;
    private final OrganizerStaffService organizerStaffService;

    public OrganizerEmployeeController(
            IdentityService identityService,
            OrganizerStaffService organizerStaffService
    ) {
        this.identityService = identityService;
        this.organizerStaffService = organizerStaffService;
    }

    @GetMapping("/employees")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<List<OrganizerEmployeeResponse>> listEmployees(Authentication authentication) {
        User organizer = identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
        return ResponseEntity.ok(organizerStaffService.listEmployees(organizer));
    }

    @PostMapping("/employees")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<OrganizerEmployeeResponse> createEmployee(
            Authentication authentication,
            @Valid @RequestBody CreateEmployeeRequest request
    ) {
        User organizer = identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
        OrganizerEmployeeResponse created = organizerStaffService.createEmployee(organizer, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/employees/{staffId}")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<OrganizerEmployeeResponse> updateEmployee(
            Authentication authentication,
            @PathVariable UUID staffId,
            @Valid @RequestBody UpdateEmployeeRequest request
    ) {
        User organizer = identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
        return ResponseEntity.ok(organizerStaffService.updateEmployee(organizer, staffId, request));
    }

    @PostMapping("/employees/{staffId}/deactivate")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<OrganizerEmployeeResponse> deactivateEmployee(
            Authentication authentication,
            @PathVariable UUID staffId
    ) {
        User organizer = identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
        return ResponseEntity.ok(organizerStaffService.deactivateEmployee(organizer, staffId));
    }

    @PostMapping("/employees/{staffId}/invite")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<OrganizerEmployeeResponse> inviteEmployee(
            Authentication authentication,
            @PathVariable UUID staffId
    ) {
        User organizer = identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
        return ResponseEntity.ok(organizerStaffService.resendInvite(organizer, staffId));
    }

    @PatchMapping("/employees/{staffId}/status")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<OrganizerEmployeeResponse> updateEmployeeStatus(
            Authentication authentication,
            @PathVariable UUID staffId,
            @Valid @RequestBody UpdateEmployeeStatusRequest request
    ) {
        User organizer = identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
        return ResponseEntity.ok(organizerStaffService.updateEmployeeStatus(organizer, staffId, request));
    }

    @GetMapping("/{organizerId}/employees/{staffId}")
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ORGANIZER_EMPLOYEE')")
    public ResponseEntity<OrganizerEmployeeResponse> getScopedEmployee(
            Authentication authentication,
            @PathVariable UUID organizerId,
            @PathVariable UUID staffId
    ) {
        User actor = identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
        return ResponseEntity.ok(organizerStaffService.getEmployeeForOrganizer(actor, organizerId, staffId));
    }
}
