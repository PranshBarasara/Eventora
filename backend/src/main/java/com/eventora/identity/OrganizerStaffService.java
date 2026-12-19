package com.eventora.identity;

import com.eventora.common.BusinessException;
import com.eventora.common.ForbiddenOperationException;
import com.eventora.common.ResourceNotFoundException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrganizerStaffService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final OrganizerStaffRepository organizerStaffRepository;
    private final IdentityService identityService;
    private final KeycloakAdminService keycloakAdminService;
    private final ObjectMapper objectMapper;
    private final int maxActiveEmployees;

    public OrganizerStaffService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            OrganizerStaffRepository organizerStaffRepository,
            IdentityService identityService,
            KeycloakAdminService keycloakAdminService,
            ObjectMapper objectMapper,
            @Value("${app.identity.max-active-employees-per-organizer:3}") int maxActiveEmployees
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.organizerStaffRepository = organizerStaffRepository;
        this.identityService = identityService;
        this.keycloakAdminService = keycloakAdminService;
        this.objectMapper = objectMapper;
        this.maxActiveEmployees = maxActiveEmployees;
    }

    @Transactional(readOnly = true)
    public List<OrganizerEmployeeResponse> listEmployees(User organizer) {
        return organizerStaffRepository.findAllByOrganizerIdOrderByCreatedAtAsc(organizer.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public OrganizerEmployeeResponse createEmployee(User organizer, CreateEmployeeRequest request) {
        if (request.permissions().contains(StaffPermission.MANAGE_EVENT_CONFIG)) {
            throw new ForbiddenOperationException("Employees cannot be granted organizer-owner configuration permissions");
        }

        long activeCount = organizerStaffRepository.countByOrganizerIdAndStatus(organizer.getId(), StaffStatus.ACTIVE);
        if (activeCount >= maxActiveEmployees) {
            throw new BusinessException(
                    "Maximum active employee limit (" + maxActiveEmployees + ") reached for this organizer",
                    HttpStatus.CONFLICT
            );
        }

        String cleanEmail = request.email().trim();
        String cleanName = request.fullName().trim();

        if (cleanEmail.equalsIgnoreCase(organizer.getEmail())) {
            throw new BusinessException("Organizer cannot add themselves as an employee", HttpStatus.BAD_REQUEST);
        }

        String resolvedSubject;
        if (request.oidcSubject() != null && !request.oidcSubject().isBlank()) {
            resolvedSubject = request.oidcSubject().trim();
        } else if (request.password() != null && !request.password().isBlank()) {
            resolvedSubject = keycloakAdminService.provisionEmployeeUser(cleanEmail, cleanName, request.password());
        } else {
            resolvedSubject = "pending:" + UUID.randomUUID();
        }

        if (resolvedSubject.equals(organizer.getOidcSubject())) {
            throw new BusinessException("Organizer cannot add themselves as an employee", HttpStatus.BAD_REQUEST);
        }

        User employee = userRepository.findByOidcSubject(resolvedSubject)
                .or(() -> userRepository.findByEmailIgnoreCase(cleanEmail))
                .orElseGet(() -> new User(
                        UUID.randomUUID(),
                        resolvedSubject,
                        cleanEmail,
                        cleanName,
                        UserStatus.ACTIVE
                ));
        if (!resolvedSubject.startsWith("pending:")) {
            employee.setOidcSubject(resolvedSubject);
        }

        organizerStaffRepository.findByEmployeeId(employee.getId()).ifPresent(existing -> {
            if (!existing.getOrganizer().getId().equals(organizer.getId())) {
                throw new ForbiddenOperationException("User is already assigned to another organizer");
            }
            throw new BusinessException("Employee is already registered under this organizer", HttpStatus.CONFLICT);
        });

        Role employeeRole = roleRepository.findByName(RoleName.ORGANIZER_EMPLOYEE.name())
                .orElseThrow(() -> new IllegalStateException("ORGANIZER_EMPLOYEE role missing"));
        employee.setRoles(Set.of(employeeRole));
        employee.setEmail(request.email());
        employee.setFullName(request.fullName());
        employee.setStatus(UserStatus.ACTIVE);
        employee = userRepository.save(employee);

        List<String> permissionNames = request.permissions().stream().map(Enum::name).sorted().toList();
        String permissionsJson = serializePermissions(permissionNames);

        OrganizerStaff staff = new OrganizerStaff(
                UUID.randomUUID(),
                organizer,
                employee,
                StaffStatus.ACTIVE,
                permissionsJson,
                organizer.getId()
        );
        staff.setInvitationSentAt(Instant.now());
        staff.setInvitationCount(1);
        staff = organizerStaffRepository.save(staff);

        return toResponse(staff);
    }

    @Transactional
    public OrganizerEmployeeResponse updateEmployee(
            User organizer,
            UUID staffId,
            UpdateEmployeeRequest request
    ) {
        if (request.permissions().contains(StaffPermission.MANAGE_EVENT_CONFIG)) {
            throw new ForbiddenOperationException("Employees cannot be granted organizer-owner configuration permissions");
        }

        OrganizerStaff staff = organizerStaffRepository.findByIdAndOrganizerId(staffId, organizer.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Employee record not found for organizer"));

        User employee = staff.getEmployee();
        employee.setEmail(request.email().trim());
        employee.setFullName(request.fullName().trim());
        userRepository.save(employee);

        List<String> permissionNames = request.permissions().stream().map(Enum::name).sorted().toList();
        staff.setPermissions(serializePermissions(permissionNames));
        staff.setUpdatedBy(organizer.getId());
        return toResponse(organizerStaffRepository.save(staff));
    }

    @Transactional
    public OrganizerEmployeeResponse deactivateEmployee(User organizer, UUID staffId) {
        OrganizerStaff staff = organizerStaffRepository.findByIdAndOrganizerId(staffId, organizer.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Employee record not found for organizer"));

        staff.setStatus(StaffStatus.INACTIVE);
        staff.setUpdatedBy(organizer.getId());
        keycloakAdminService.setUserEnabled(staff.getEmployee().getOidcSubject(), false);
        return toResponse(organizerStaffRepository.save(staff));
    }

    @Transactional
    public OrganizerEmployeeResponse resendInvite(User organizer, UUID staffId) {
        OrganizerStaff staff = organizerStaffRepository.findByIdAndOrganizerId(staffId, organizer.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Employee record not found for organizer"));

        if (staff.getStatus() == StaffStatus.REVOKED) {
            throw new BusinessException("Cannot invite a revoked employee", HttpStatus.CONFLICT);
        }

        staff.setInvitationSentAt(Instant.now());
        staff.setInvitationCount(staff.getInvitationCount() + 1);
        staff.setUpdatedBy(organizer.getId());
        return toResponse(organizerStaffRepository.save(staff));
    }

    @Transactional
    public OrganizerEmployeeResponse updateEmployeeStatus(
            User organizer,
            UUID staffId,
            UpdateEmployeeStatusRequest request
    ) {
        OrganizerStaff staff = organizerStaffRepository.findByIdAndOrganizerId(staffId, organizer.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Employee record not found for organizer"));

        if (request.status() == StaffStatus.ACTIVE && staff.getStatus() != StaffStatus.ACTIVE) {
            long activeCount = organizerStaffRepository.countByOrganizerIdAndStatus(organizer.getId(), StaffStatus.ACTIVE);
            if (activeCount >= maxActiveEmployees) {
                throw new BusinessException(
                        "Maximum active employee limit (" + maxActiveEmployees + ") reached for this organizer",
                        HttpStatus.CONFLICT
                );
            }
        }

        staff.setStatus(request.status());
        staff.setUpdatedBy(organizer.getId());
        keycloakAdminService.setUserEnabled(
                staff.getEmployee().getOidcSubject(),
                request.status() == StaffStatus.ACTIVE
        );
        staff = organizerStaffRepository.save(staff);
        return toResponse(staff);
    }

    @Transactional(readOnly = true)
    public OrganizerEmployeeResponse getEmployeeForOrganizer(User actor, UUID organizerId, UUID staffId) {
        if (!actor.getId().equals(organizerId)) {
            OrganizerStaff membership = organizerStaffRepository.findByEmployeeIdAndStatus(actor.getId(), StaffStatus.ACTIVE)
                    .orElseThrow(() -> new ForbiddenOperationException("Access denied to organizer resources"));
            if (!membership.getOrganizer().getId().equals(organizerId)) {
                throw new ForbiddenOperationException("Access denied to another organizer's resources");
            }
        }
        OrganizerStaff staff = organizerStaffRepository.findByIdAndOrganizerId(staffId, organizerId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee record not found"));
        return toResponse(staff);
    }

    private OrganizerEmployeeResponse toResponse(OrganizerStaff staff) {
        return new OrganizerEmployeeResponse(
                staff.getId(),
                staff.getEmployee().getId(),
                staff.getOrganizer().getId(),
                staff.getEmployee().getEmail(),
                staff.getEmployee().getFullName(),
                staff.getStatus(),
                identityService.parsePermissions(staff.getPermissions()),
                staff.getInvitationSentAt(),
                staff.getInvitationCount(),
                staff.getCreatedAt(),
                staff.getUpdatedAt()
        );
    }

    private String serializePermissions(List<String> permissions) {
        try {
            return objectMapper.writeValueAsString(permissions);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to serialize staff permissions", ex);
        }
    }
}
