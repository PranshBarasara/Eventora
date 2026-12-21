package com.eventora.verification;

import java.time.Instant;
import java.util.UUID;

public record EventReviewDto(
        UUID id,
        UUID eventId,
        UUID actorUserId,
        String actorName,
        String actorEmail,
        EventReviewAction action,
        String reason,
        String notes,
        Instant createdAt
) {
}
