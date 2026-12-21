package com.eventora.event;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record EventResponse(
        UUID id,
        UUID organizerId,
        String organizerName,
        UUID categoryId,
        String categoryName,
        UUID eventTypeId,
        String eventTypeCode,
        String eventTypeName,
        String customEventTypeLabel,
        String title,
        String slug,
        String description,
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
        EventStatus status,
        Instant submittedAt,
        Instant reviewedAt,
        Instant publishedAt,
        String latestReviewNotes,
        List<EventMediaDto> media,
        List<EventDocumentDto> documents,
        Instant createdAt,
        Instant updatedAt
) {
}
