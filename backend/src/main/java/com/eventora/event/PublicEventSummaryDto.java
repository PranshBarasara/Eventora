package com.eventora.event;

import java.time.Instant;
import java.util.UUID;

public record PublicEventSummaryDto(
        UUID id,
        String title,
        String slug,
        String categoryName,
        String eventTypeName,
        String customEventTypeLabel,
        Instant startAt,
        Instant endAt,
        String timezone,
        String venueName,
        String city,
        String country,
        SeatingMode seatingMode,
        UUID posterMediaId
) {
}
