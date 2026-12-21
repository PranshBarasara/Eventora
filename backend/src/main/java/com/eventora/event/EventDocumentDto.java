package com.eventora.event;

import java.time.Instant;
import java.util.UUID;

public record EventDocumentDto(
        UUID id,
        String documentType,
        String originalFilename,
        String contentType,
        long fileSize,
        Instant createdAt
) {
}
