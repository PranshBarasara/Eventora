package com.eventora.identity;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record OrganizerEmployeeResponse(
        UUID staffId,
        UUID employeeUserId,
        UUID organizerUserId,
        String email,
        String fullName,
        StaffStatus status,
        List<String> permissions,
        Instant createdAt,
        Instant updatedAt
) {
}
