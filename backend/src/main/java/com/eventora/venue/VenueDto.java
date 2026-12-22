package com.eventora.venue;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record VenueDto(
        UUID id,
        UUID organizerId,
        String name,
        String address,
        String city,
        String state,
        String country,
        String postalCode,
        int capacity,
        List<String> facilities,
        BigDecimal latitude,
        BigDecimal longitude,
        Instant createdAt,
        Instant updatedAt
) {
}
