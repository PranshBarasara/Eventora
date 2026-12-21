package com.eventora.verification;

import com.eventora.event.EventStatus;
import java.time.Instant;
import java.util.UUID;

public record AdminEventReviewQueueItemDto(
        UUID eventId,
        String title,
        String slug,
        UUID organizerId,
        String organizerName,
        String categoryName,
        String eventTypeName,
        String customEventTypeLabel,
        String city,
        String country,
        Instant startAt,
        EventStatus status,
        Instant submittedAt,
        Instant reviewedAt,
        Instant publishedAt
) {
}
