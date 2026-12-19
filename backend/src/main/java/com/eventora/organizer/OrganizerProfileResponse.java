package com.eventora.organizer;

import java.time.Instant;
import java.util.UUID;

public record OrganizerProfileResponse(
        UUID id,
        UUID userId,
        String organizationName,
        OrganizationType organizationType,
        String contactPerson,
        String email,
        String phone,
        String address,
        String city,
        String state,
        String country,
        String postalCode,
        String website,
        String description,
        boolean hasLogo,
        OrganizerStatus status,
        String rejectionReason,
        Instant createdAt,
        Instant updatedAt
) {
}
