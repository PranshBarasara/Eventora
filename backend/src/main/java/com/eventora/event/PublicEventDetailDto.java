package com.eventora.event;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PublicEventDetailDto(
        UUID id,
        String title,
        String slug,
        String description,
        String organizerName,
        String categoryName,
        String eventTypeName,
        String customEventTypeLabel,
        String language,
        List<String> tags,
        Instant startAt,
        Instant endAt,
        String timezone,
        String venueName,
        String address,
        String city,
        String state,
        String country,
        BigDecimal latitude,
        BigDecimal longitude,
        SeatingMode seatingMode,
        String initialTicketSetup,
        String registrationRequirements,
        List<EventMediaDto> media
) {
}
