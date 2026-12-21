package com.eventora.event;

import java.time.Instant;
import java.util.UUID;

public record EventMediaDto(
        UUID id,
        EventMediaType mediaType,
        String originalFilename,
        String contentType,
        long fileSize,
        int sortOrder,
        Instant createdAt
) {
}
