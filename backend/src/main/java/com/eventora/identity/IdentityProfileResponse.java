package com.eventora.identity;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record IdentityProfileResponse(
        UUID id,
        String oidcSubject,
        String email,
        String fullName,
        UserStatus status,
        List<String> roles,
        UUID organizerId,
        List<String> permissions,
        Instant createdAt
) {
}
