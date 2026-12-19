package com.eventora.organizer;

import java.time.Instant;
import java.util.UUID;

public record OrganizerDocumentResponse(
        UUID id,
        UUID organizerId,
        DocumentCategory category,
        String originalFilename,
        String contentType,
        long fileSize,
        DocumentStatus status,
        String reviewNotes,
        Instant createdAt
) {
}
