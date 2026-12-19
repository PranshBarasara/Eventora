package com.eventora.identity;

import com.eventora.common.ForbiddenOperationException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class IdentityService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final OrganizerStaffRepository organizerStaffRepository;
    private final ObjectMapper objectMapper;

    public IdentityService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            OrganizerStaffRepository organizerStaffRepository,
            ObjectMapper objectMapper
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.organizerStaffRepository = organizerStaffRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public User syncAndValidateUser(Jwt jwt, Collection<? extends GrantedAuthority> authorities) {
        String subject = jwt.getSubject();
        if (subject == null || subject.isBlank()) {
            throw new ForbiddenOperationException("Missing OIDC subject");
        }

        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank()) {
            email = subject + "@eventora.local";
        }

        String fullName = jwt.getClaimAsString("name");
        if (fullName == null || fullName.isBlank()) {
            String givenName = jwt.getClaimAsString("given_name");
            String familyName = jwt.getClaimAsString("family_name");
            if (givenName != null || familyName != null) {
                fullName = ((givenName != null ? givenName : "") + " " + (familyName != null ? familyName : "")).trim();
            } else {
                fullName = email;
            }
        }

        final String resolvedEmail = email;
        final String resolvedName = fullName;

        User user = userRepository.findByOidcSubject(subject)
                .orElseGet(() -> userRepository.findByEmailIgnoreCase(resolvedEmail)
                        .filter(existing -> existing.getOidcSubject().startsWith("pending:"))
                        .map(existing -> {
                            existing.setOidcSubject(subject);
                            return existing;
                        })
                        .orElseGet(() -> new User(UUID.randomUUID(), subject, resolvedEmail, resolvedName, UserStatus.ACTIVE)));

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new ForbiddenOperationException("Account is " + user.getStatus().name().toLowerCase());
        }

        user.setEmail(resolvedEmail);
        user.setFullName(resolvedName);

        Set<Role> syncedRoles = new LinkedHashSet<>();
        for (GrantedAuthority authority : authorities) {
            String roleName = authority.getAuthority();
            if (roleName.startsWith("ROLE_")) {
                roleName = roleName.substring(5);
            }
            roleRepository.findByName(roleName).ifPresent(syncedRoles::add);
        }

        if (syncedRoles.isEmpty() && user.getRoles().isEmpty()) {
            roleRepository.findByName(RoleName.CUSTOMER.name()).ifPresent(syncedRoles::add);
        }

        if (!syncedRoles.isEmpty()) {
            user.setRoles(syncedRoles);
        }

        return userRepository.save(user);
    }

    @Transactional
    public IdentityProfileResponse getCurrentProfile(Jwt jwt, Collection<? extends GrantedAuthority> authorities) {
        User user = syncAndValidateUser(jwt, authorities);
        List<String> roleNames = user.getRoles().stream()
                .map(Role::getName)
                .sorted()
                .toList();

        UUID organizerId = null;
        List<String> permissions = new ArrayList<>();

        if (roleNames.contains(RoleName.ORGANIZER.name())) {
            organizerId = user.getId();
            permissions = List.of(
                    StaffPermission.MANAGE_EVENT_CONFIG.name(),
                    StaffPermission.VIEW_ATTENDEES.name(),
                    StaffPermission.SCAN_TICKETS.name(),
                    StaffPermission.VIEW_CHECKIN_RECORDS.name()
            );
        } else if (roleNames.contains(RoleName.ORGANIZER_EMPLOYEE.name())) {
            OrganizerStaff staff = organizerStaffRepository.findByEmployeeIdAndStatus(user.getId(), StaffStatus.ACTIVE)
                    .orElseThrow(() -> new ForbiddenOperationException("Employee account is not active for any organizer"));
            organizerId = staff.getOrganizer().getId();
            permissions = parsePermissions(staff.getPermissions());
        }

        return new IdentityProfileResponse(
                user.getId(),
                user.getOidcSubject(),
                user.getEmail(),
                user.getFullName(),
                user.getStatus(),
                roleNames,
                organizerId,
                permissions,
                user.getCreatedAt()
        );
    }

    @Transactional
    public IdentityRolesResponse getCurrentRoles(Jwt jwt, Collection<? extends GrantedAuthority> authorities) {
        IdentityProfileResponse profile = getCurrentProfile(jwt, authorities);
        return new IdentityRolesResponse(profile.roles(), profile.permissions(), profile.status().name());
    }

    public List<String> parsePermissions(String rawPermissions) {
        try {
            return objectMapper.readValue(rawPermissions, new TypeReference<List<String>>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }
}
