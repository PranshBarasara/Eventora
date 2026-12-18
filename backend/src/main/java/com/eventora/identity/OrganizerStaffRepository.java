package com.eventora.identity;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrganizerStaffRepository extends JpaRepository<OrganizerStaff, UUID> {
    List<OrganizerStaff> findAllByOrganizerIdOrderByCreatedAtAsc(UUID organizerUserId);
    Optional<OrganizerStaff> findByIdAndOrganizerId(UUID id, UUID organizerUserId);
    Optional<OrganizerStaff> findByEmployeeIdAndStatus(UUID employeeUserId, StaffStatus status);
    Optional<OrganizerStaff> findByEmployeeId(UUID employeeUserId);
    long countByOrganizerIdAndStatus(UUID organizerUserId, StaffStatus status);
}
